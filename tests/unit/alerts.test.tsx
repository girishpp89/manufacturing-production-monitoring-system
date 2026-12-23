import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AlertsView } from "@/components/alerts/AlertsView";
import { ToastProvider } from "@/components/feedback/Toast";
import { AppDataProvider, useAppData } from "@/context/AppDataProvider";
import { DEFAULT_FILTERS } from "@/lib/filters";
import { STORAGE_KEY } from "@/lib/store/data-store";
import { seed } from "@/lib/seed";
import {
  alertsInScope,
  countUnacknowledgedAlerts,
  EMPTY_ALERT_LIST_FILTERS,
  filterAlerts,
  parseAlertListFilters,
  sortAlerts,
  unacknowledgedBySeverity,
} from "@/utils/alerts";
import { machineStates } from "@/utils/kpi";
import { pickOption } from "./select-helpers";

const nav = vi.hoisted(() => ({
  pathname: "/alerts",
  search: "",
  push: vi.fn<(href: string, options?: { scroll?: boolean }) => void>(),
  replace: vi.fn<(href: string, options?: { scroll?: boolean }) => void>(),
  back: vi.fn<() => void>(),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
  useRouter: () => ({ push: nav.push, replace: nav.replace, back: nav.back, prefetch: vi.fn(), refresh: vi.fn() }),
}));

beforeEach(() => {
  nav.pathname = "/alerts";
  nav.search = "";
  nav.push.mockReset();
  nav.replace.mockReset();
  nav.back.mockReset();
  window.localStorage.clear();
});

/** Exposes derived state so tests can check side effects (or their absence). */
function StateProbe() {
  const { dataset } = useAppData();
  const m04 = machineStates(dataset, DEFAULT_FILTERS).find((s) => s.machine.id === "M04")?.snapshot?.status;
  const wo102 = dataset.workOrders.find((o) => o.id === "WO-102");
  return (
    <output data-testid="probe">{`unack=${countUnacknowledgedAlerts(dataset.alerts, DEFAULT_FILTERS)} m04=${m04} wo102=${wo102?.status}/${wo102?.completedUnits}`}</output>
  );
}

function Providers({ children }: { children: ReactNode }) {
  return (
    <AppDataProvider>
      <ToastProvider>
        {children}
        <StateProbe />
      </ToastProvider>
    </AppDataProvider>
  );
}

const renderAlerts = () => render(<AlertsView />, { wrapper: Providers });
/** Alert IDs of the table rows (jsdom renders table and cards; rows are enough). */
const rowIds = () => [...document.querySelectorAll("tr[data-alert-id]")].map((row) => row.getAttribute("data-alert-id"));
const row = (id: string) => document.querySelector<HTMLElement>(`tr[data-alert-id="${id}"]`)!;

describe("alert list helpers", () => {
  const today = sortAlerts(alertsInScope(seed.alerts, DEFAULT_FILTERS));

  it("orders unacknowledged first, then severity, then oldest", () => {
    expect(today.map((a) => a.id)).toEqual(["AL-001", "AL-002", "AL-004", "AL-003"]);
  });

  it("filters by severity and acknowledgement, ignoring unknown URL values", () => {
    expect(filterAlerts(today, { severity: "High", status: null }).map((a) => a.id)).toEqual(["AL-002", "AL-004"]);
    expect(filterAlerts(today, { severity: null, status: "acknowledged" }).map((a) => a.id)).toEqual(["AL-003"]);
    expect(filterAlerts(today, { severity: "Info", status: "unacknowledged" })).toEqual([]);
    expect(parseAlertListFilters(new URLSearchParams("severity=Critical&status=acknowledged"))).toEqual({ severity: "Critical", status: "acknowledged" });
    expect(parseAlertListFilters(new URLSearchParams("severity=Low&status=open"))).toEqual(EMPTY_ALERT_LIST_FILTERS);
  });

  it("counts unacknowledged alerts by severity", () => {
    expect(unacknowledgedBySeverity(today)).toEqual({ Critical: 1, High: 2, Info: 0 });
  });
});

describe("AlertsView", () => {
  it("shows the scoped summary and every alert in order, acknowledged ones included", () => {
    renderAlerts();
    const summary = screen.getByRole("region", { name: /Alert summary/ });
    expect(summary).toHaveTextContent("3");
    expect(summary).toHaveTextContent("(1 Critical · 2 High)");
    expect(rowIds()).toEqual(["AL-001", "AL-002", "AL-004", "AL-003"]);
    expect(screen.getByText("Showing 4 of 4 alerts")).toBeInTheDocument();
    const acknowledged = within(row("AL-003")).getByRole("button", { name: "Acknowledged" });
    expect(acknowledged).toBeDisabled();
    expect(acknowledged).toHaveAccessibleDescription("AL-003 is already acknowledged; there is nothing more to record.");
  });

  it("scopes to the plant and shows a true empty state for a date with no alerts", () => {
    nav.search = "plant=PA";
    const { unmount } = renderAlerts();
    expect(rowIds()).toEqual(["AL-004"]);
    unmount();
    nav.search = "date=2026-12-21";
    renderAlerts();
    expect(screen.getByText("No alerts in this context")).toBeInTheDocument();
  });

  it("filters locally, mirrors the URL and clears to the full list", async () => {
    const user = userEvent.setup();
    renderAlerts();
    await pickOption(user, screen.getByRole("combobox", { name: "Severity" }), "Info");
    await pickOption(user, screen.getByRole("combobox", { name: "Acknowledgement status" }), "unacknowledged");
    expect(screen.getByText("No alerts match")).toBeInTheDocument();
    expect(nav.replace).toHaveBeenLastCalledWith("/alerts?severity=Info&status=unacknowledged", { scroll: false });
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(rowIds()).toHaveLength(4);
  });

  it("acknowledges from the list: cancel changes nothing, confirm 3 → 2 with no side effects", async () => {
    const user = userEvent.setup();
    renderAlerts();
    const probe = screen.getByTestId("probe");
    expect(probe).toHaveTextContent("unack=3 m04=Fault wo102=Delayed/20");

    await user.click(within(row("AL-001")).getByRole("button", { name: "Acknowledge AL-001" }));
    const dialog = screen.getByRole("dialog", { name: "Acknowledge AL-001?" });
    expect(dialog).toHaveTextContent("It does not resolve the M04 fault or its status, or WO-102.");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(probe).toHaveTextContent("unack=3");

    await user.click(within(row("AL-001")).getByRole("button", { name: "Acknowledge AL-001" }));
    await user.click(screen.getByRole("button", { name: "Confirm Acknowledgement" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("AL-001 acknowledged")).toBeInTheDocument();
    expect(probe).toHaveTextContent("unack=2 m04=Fault wo102=Delayed/20");
    expect(within(row("AL-001")).getByRole("button", { name: "Acknowledged" })).toBeDisabled();
    // Acknowledged alerts move below the unacknowledged ones but stay listed.
    expect(rowIds()).toEqual(["AL-002", "AL-004", "AL-001", "AL-003"]);
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    expect(stored.alerts["AL-001"]).toEqual({ acknowledgedAt: "2026-12-22T18:00:00+05:30", acknowledgedBy: "Demo supervisor" });
  });

  it("opens details through ?alert= from View Details", async () => {
    const user = userEvent.setup();
    nav.search = "severity=Critical";
    renderAlerts();
    await user.click(within(row("AL-001")).getByRole("button", { name: "View Details for AL-001" }));
    expect(nav.push).toHaveBeenCalledWith("/alerts?severity=Critical&alert=AL-001", { scroll: false });
  });

  it("shows AL-001 details with current machine and order state, links, and acknowledges from the drawer", async () => {
    const user = userEvent.setup();
    nav.search = "alert=AL-001";
    renderAlerts();
    const drawer = screen.getByRole("dialog", { name: "Hydraulic press M04 fault detected" });
    expect(drawer).toHaveTextContent("M04 (Hydraulic Press): Fault in the latest snapshot of the day.");
    expect(drawer).toHaveTextContent("WO-102 (Chassis): Delayed, overdue, 20/80 units");
    expect(within(drawer).getByRole("link", { name: "Inspect Machine" })).toHaveAttribute("href", "/machines?machine=M04");
    expect(within(drawer).getByRole("link", { name: "View Work Order" })).toHaveAttribute("href", "/work-orders/WO-102");

    await user.click(within(drawer).getByRole("button", { name: "Acknowledge Alert" }));
    await user.click(screen.getByRole("button", { name: "Confirm Acknowledgement" }));
    const updated = screen.getByRole("dialog", { name: "Hydraulic press M04 fault detected" });
    expect(updated).toHaveTextContent("Acknowledged 22 Dec, 6:00 PM by Demo supervisor");
    expect(within(updated).getByRole("button", { name: "Acknowledged" })).toBeDisabled();
    expect(screen.getByTestId("probe")).toHaveTextContent("m04=Fault");
  });

  it("labels an alert outside the filters, and explains an unknown ID", () => {
    nav.search = "plant=PA&alert=AL-001";
    const { unmount } = renderAlerts();
    const note = screen.getByRole("note");
    expect(note).toHaveTextContent("AL-001 was raised in Plant B · Shift A · 22 December 2026");
    expect(within(note).getByRole("link", { name: "Switch filters to this context" })).toHaveAttribute("href", "/alerts?plant=PB&shift=S1&alert=AL-001");
    unmount();
    nav.search = "alert=AL-999";
    renderAlerts();
    expect(screen.getByRole("dialog", { name: "Alert not found" })).toBeInTheDocument();
  });
});

describe("AlertDetailDrawer announcements", () => {
  it("announces the acknowledgement inside the drawer (the page toast is inert behind the modal)", async () => {
    const user = userEvent.setup();
    nav.search = "alert=AL-001";
    renderAlerts();
    const state = document.getElementById("alert-ack-state")!;
    expect(state).toHaveAttribute("aria-live", "polite");
    expect(state).toHaveTextContent("Unacknowledged");
    await user.click(screen.getByRole("button", { name: "Acknowledge Alert" }));
    await user.click(screen.getByRole("button", { name: "Confirm Acknowledgement" }));
    expect(state).toHaveTextContent("Acknowledged 22 Dec, 6:00 PM by Demo supervisor");
  });
});
