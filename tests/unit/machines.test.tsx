import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/feedback/Toast";
import { MachinesView } from "@/components/machines/MachinesView";
import { AppDataProvider } from "@/context/AppDataProvider";
import { DEFAULT_FILTERS } from "@/lib/filters";
import { seed } from "@/lib/seed";
import { machineStates } from "@/utils/kpi";
import {
  alertsForMachine,
  EMPTY_MACHINE_LIST_FILTERS,
  filterMachineStates,
  hasMachineListFilters,
  parseMachineListFilters,
} from "@/utils/machines";
import { openSelect, pickOption } from "./select-helpers";

const nav = vi.hoisted(() => ({
  pathname: "/machines",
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
  nav.pathname = "/machines";
  nav.search = "";
  nav.push.mockReset();
  nav.replace.mockReset();
  nav.back.mockReset();
  window.localStorage.clear();
});

function Providers({ children }: { children: ReactNode }) {
  return (
    <AppDataProvider>
      <ToastProvider>{children}</ToastProvider>
    </AppDataProvider>
  );
}

const renderMachines = () => render(<MachinesView />, { wrapper: Providers });

/** Machine IDs of the rendered cards, in order. */
const cardIds = () => [...document.querySelectorAll("li[data-machine-id]")].map((li) => li.getAttribute("data-machine-id"));

function summary(label: string): string {
  const grid = document.querySelector<HTMLElement>('dl[aria-label="Machine summary"]');
  const dt = grid && [...grid.querySelectorAll("dt")].find((term) => term.textContent?.trim().startsWith(label));
  if (!dt) throw new Error(`No summary card ${label}`);
  return dt.parentElement?.querySelector("dd")?.textContent ?? "";
}

describe("machine list helpers", () => {
  const states = machineStates(seed, DEFAULT_FILTERS);
  const allLines = seed.lines;

  it("orders exceptions first: Fault, Maintenance, Idle, then Running by ID", () => {
    expect(filterMachineStates(states, EMPTY_MACHINE_LIST_FILTERS).map((s) => s.machine.id)).toEqual(["M04", "M05", "M03", "M01", "M02", "M06"]);
  });

  it("searches ID and name case-insensitively, ignoring surrounding spaces", () => {
    const find = (query: string) => filterMachineStates(states, { ...EMPTY_MACHINE_LIST_FILTERS, query }).map((s) => s.machine.id);
    expect(find("  m04 ")).toEqual(["M04"]);
    expect(find("STATION")).toEqual(["M05", "M02", "M06"]);
    expect(find("xyz")).toEqual([]);
  });

  it("filters by line and status, combined", () => {
    expect(filterMachineStates(states, { query: "", lineId: "B-L1", status: null }).map((s) => s.machine.id)).toEqual(["M04", "M05"]);
    expect(filterMachineStates(states, { query: "", lineId: "B-L1", status: "Running" })).toEqual([]);
    expect(filterMachineStates(states, { query: "", lineId: null, status: "Running" }).map((s) => s.machine.id)).toEqual(["M01", "M02", "M06"]);
  });

  it("treats a machine without a snapshot as 'no data', never as Idle", () => {
    const unobserved = machineStates(seed, { ...DEFAULT_FILTERS, date: "2026-12-25" });
    expect(filterMachineStates(unobserved, { query: "", lineId: null, status: "Idle" })).toEqual([]);
    expect(filterMachineStates(unobserved, { query: "", lineId: null, status: "no-data" })).toHaveLength(6);
  });

  it("parses URL filters and ignores a line outside the plant scope or an unknown status", () => {
    const params = new URLSearchParams("q=press&line=A-L1&status=Broken");
    expect(parseMachineListFilters(params, allLines)).toEqual({ query: "press", lineId: "A-L1", status: null });
    const plantB = allLines.filter((line) => line.plantId === "PB");
    expect(parseMachineListFilters(params, plantB).lineId).toBeNull();
    expect(parseMachineListFilters(new URLSearchParams("status=no-data"), allLines).status).toBe("no-data");
    expect(hasMachineListFilters(EMPTY_MACHINE_LIST_FILTERS)).toBe(false);
    expect(hasMachineListFilters({ ...EMPTY_MACHINE_LIST_FILTERS, query: "  " })).toBe(false);
  });

  it("finds the alerts raised against a machine on a date", () => {
    expect(alertsForMachine(seed.alerts, "M04", "2026-12-22").map((a) => a.id)).toEqual(["AL-001"]);
    expect(alertsForMachine(seed.alerts, "M05", "2026-12-22").map((a) => a.id)).toEqual(["AL-003"]);
    expect(alertsForMachine(seed.alerts, "M04", "2026-12-21")).toEqual([]);
  });
});

describe("MachinesView", () => {
  it("shows the baseline summary and exception-first cards", () => {
    renderMachines();
    expect(summary("Availability")).toContain("4/6");
    expect(summary("Availability")).toContain("66.67% available");
    expect(summary("Running")).toContain("M01, M02, M06");
    expect(summary("Idle")).toContain("M03");
    expect(summary("Fault")).toContain("M04 · action required");
    expect(summary("Maintenance")).toContain("M05");
    expect(summary("Maint. & Idle")).toContain("1 Maint. · 1 Idle");
    expect(screen.getByText("Showing 6 of 6 machines")).toHaveAttribute("role", "status");
    expect(cardIds()).toEqual(["M04", "M05", "M03", "M01", "M02", "M06"]);

    const m04 = document.querySelector<HTMLElement>('li[data-machine-id="M04"]');
    if (!m04) throw new Error("M04 card missing");
    expect(m04).toHaveTextContent("Hydraulic pressure fault; inspection required");
    expect(m04).toHaveTextContent("Order WO-102 · Alert AL-001");
    expect(within(m04).getByRole("button", { name: "Inspect Fault M04 Hydraulic Press" })).toBeInTheDocument();
    // Read-only: no machine controls anywhere on the page.
    expect(screen.queryByRole("button", { name: /start|stop|restart machine|reset machine/i })).not.toBeInTheDocument();
  });

  it("uses Shift A's own snapshots (M03 Running at 2 PM)", () => {
    nav.search = "shift=S1";
    renderMachines();
    expect(summary("Running")).toContain("M01, M02, M03, M06");
    expect(summary("Idle")).toContain("None");
    expect(cardIds()).toEqual(["M04", "M05", "M01", "M02", "M03", "M06"]);
  });

  it("scopes summary, lines and cards to Plant B", async () => {
    const user = userEvent.setup();
    nav.search = "plant=PB";
    renderMachines();
    expect(summary("Availability")).toContain("1/3");
    expect(cardIds()).toEqual(["M04", "M05", "M06"]);
    const list = await openSelect(user, screen.getByRole("combobox", { name: "Production line" }));
    const lines = within(list).getAllByRole("option").map((o) => o.textContent);
    expect(lines).toEqual(["All Lines", "B-L1", "B-L2"]);
  });

  it("searches immediately and mirrors the search to the URL", async () => {
    const user = userEvent.setup();
    nav.search = "plant=PA";
    renderMachines();
    await user.type(screen.getByRole("searchbox", { name: "Search by machine ID or name" }), "cnc");
    expect(cardIds()).toEqual(["M01"]);
    expect(screen.getByText("Showing 1 of 3 machines")).toBeInTheDocument();
    expect(nav.replace).toHaveBeenLastCalledWith("/machines?plant=PA&q=cnc", { scroll: false });
  });

  it("filters by status and line, shows no-results, and clears only local filters", async () => {
    const user = userEvent.setup();
    nav.search = "date=2026-12-22&line=B-L1&status=Running";
    renderMachines();
    expect(screen.getByText("No machines match")).toBeInTheDocument();
    expect(screen.getByText("Showing 0 of 6 machines")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(cardIds()).toHaveLength(6);
    expect(nav.replace).toHaveBeenLastCalledWith("/machines?date=2026-12-22", { scroll: false });

    await pickOption(user, screen.getByRole("combobox", { name: "Machine status" }), "Maintenance");
    expect(cardIds()).toEqual(["M05"]);
    await user.click(screen.getByRole("button", { name: "Clear machine filters" }));
    expect(cardIds()).toHaveLength(6);
  });

  it("opens the shared inspection drawer from a card (?machine=)", async () => {
    const user = userEvent.setup();
    nav.search = "q=press";
    renderMachines();
    await user.click(screen.getByRole("button", { name: "Inspect Fault M04 Hydraulic Press" }));
    expect(nav.push).toHaveBeenCalledWith("/machines?q=press&machine=M04", { scroll: false });
  });

  it("shows M04's linked WO-102 and AL-001 in the drawer and marks the card selected", () => {
    nav.search = "machine=M04";
    renderMachines();
    const drawer = screen.getByRole("dialog", { name: "Hydraulic Press" });
    expect(within(drawer).getByRole("link", { name: /Open WO-102/ })).toHaveAttribute("href", "/work-orders/WO-102");
    expect(within(drawer).getByRole("link", { name: /View AL-001 in Alerts/ })).toHaveAttribute("href", "/alerts?alert=AL-001");
    expect(document.querySelector('li[data-machine-id="M04"]')).toHaveAttribute("data-selected", "true");
    expect(document.querySelector('li[data-machine-id="M05"]')).not.toHaveAttribute("data-selected");
  });
});
