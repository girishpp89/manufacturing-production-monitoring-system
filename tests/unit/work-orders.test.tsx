import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/feedback/Toast";
import { WorkOrderDetailProvider } from "@/components/work-orders/WorkOrderDetailContext";
import { WorkOrderDetailView } from "@/components/work-orders/WorkOrderDetailView";
import { WorkOrdersView } from "@/components/work-orders/WorkOrdersView";
import { AppDataProvider, useAppData } from "@/context/AppDataProvider";
import { DEFAULT_FILTERS } from "@/lib/filters";
import { STORAGE_KEY } from "@/lib/store/data-store";
import { seed } from "@/lib/seed";
import { computeKpis, contextReference, ordersInScope } from "@/utils/kpi";
import {
  activityNewestFirst,
  alertsForOrder,
  DEFAULT_WORK_ORDER_LIST,
  filterWorkOrders,
  machinesForOrder,
  parseWorkOrderListFilters,
  summarizeWorkOrders,
  workOrderListParamValues,
} from "@/utils/work-orders";
import { openSelect, pickOption } from "./select-helpers";

const nav = vi.hoisted(() => ({
  pathname: "/work-orders",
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
  nav.pathname = "/work-orders";
  nav.search = "";
  nav.push.mockReset();
  nav.replace.mockReset();
  nav.back.mockReset();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

function Providers({ children }: { children: ReactNode }) {
  return (
    <AppDataProvider>
      <ToastProvider>{children}</ToastProvider>
    </AppDataProvider>
  );
}

const reference = contextReference(seed, DEFAULT_FILTERS).epoch;
const today = ordersInScope(seed.workOrders, DEFAULT_FILTERS);
/** Order IDs of the visible list rows (table and cards render the same rows). */
const tableIds = () => [...document.querySelectorAll("tr[data-order-id]")].map((row) => row.getAttribute("data-order-id"));

describe("work-order list helpers", () => {
  it("summarises a unique overdue/delayed union that can overlap Running", () => {
    const summary = summarizeWorkOrders(today, reference);
    expect(summary.exceptions.map((o) => o.id)).toEqual(["WO-102", "WO-106"]);
    expect(summary.exceptionStatusCounts).toEqual({ Delayed: 1, Running: 1 });
    expect(summary.byStatus.Running.map((o) => o.id)).toEqual(["WO-101", "WO-106"]);
    expect(summary.byStatus.Queued.map((o) => o.id)).toEqual(["WO-103"]);
    expect(summary.byStatus.Complete).toHaveLength(4);
  });

  it("searches ID and product case-insensitively and combines filters", () => {
    const find = (change: Partial<typeof DEFAULT_WORK_ORDER_LIST>) =>
      filterWorkOrders(today, { ...DEFAULT_WORK_ORDER_LIST, ...change }, reference).map((o) => o.id);
    expect(find({ query: " wo-102 " })).toEqual(["WO-102"]);
    expect(find({ query: "HOUSING" })).toEqual(["WO-107", "WO-108"]);
    expect(find({ priority: "High", status: "Running" })).toEqual(["WO-101", "WO-106"]);
    expect(find({ lineId: "B-L2", status: "Complete" })).toEqual(["WO-107", "WO-108"]);
    expect(find({ exceptionsOnly: true })).toEqual(["WO-102", "WO-106"]);
    expect(find({ query: "nothing" })).toEqual([]);
  });

  it("round-trips list state through the URL and ignores unknown values", () => {
    const params = new URLSearchParams("q=ch&status=Delayed&priority=Urgent&line=B-L1&view=exceptions&sort=dueAt&dir=descending&page=2");
    const parsed = parseWorkOrderListFilters(params, seed.lines);
    expect(parsed).toEqual({
      query: "ch",
      status: "Delayed",
      priority: "Urgent",
      lineId: "B-L1",
      exceptionsOnly: true,
      sort: "dueAt",
      direction: "descending",
      page: 2,
    });
    expect(workOrderListParamValues(parsed)).toMatchObject({ q: "ch", view: "exceptions", sort: "dueAt", dir: "descending", page: "2" });
    const junk = parseWorkOrderListFilters(new URLSearchParams("status=Done&priority=Low&sort=colour&page=-3&line=A-L1"), seed.lines.filter((l) => l.plantId === "PB"));
    expect(junk).toEqual(DEFAULT_WORK_ORDER_LIST);
  });

  it("links an order to its machines and alerts, and lists activity newest first", () => {
    const wo102 = seed.workOrders.find((o) => o.id === "WO-102")!;
    expect(machinesForOrder(seed, wo102).map((s) => [s.machineId, s.shiftId])).toEqual([["M04", "S2"]]);
    expect(alertsForOrder(seed.alerts, "WO-102").map((a) => a.id)).toEqual(["AL-001", "AL-002"]);
    expect(activityNewestFirst(wo102).map((e) => e.action)).toEqual(["Status recorded: Delayed", "Order assigned"]);
    const wo105 = seed.workOrders.find((o) => o.id === "WO-105")!;
    expect(machinesForOrder(seed, wo105).map((s) => s.machineId)).toEqual(["M01", "M02"]);
  });
});

describe("WorkOrdersView", () => {
  const renderList = () => render(<WorkOrdersView />, { wrapper: Providers });

  it("lists by urgency, paginates by 6 and summarises the scope", () => {
    renderList();
    expect(tableIds()).toEqual(["WO-102", "WO-106", "WO-101", "WO-103", "WO-104", "WO-105"]);
    expect(screen.getByText("Showing 1–6 of 8 work orders")).toBeInTheDocument();
    const summary = document.querySelector('dl[aria-label="Work order summary"]');
    expect(summary).toHaveTextContent("WO-102, WO-106");
    expect(summary).toHaveTextContent("1 Delayed · 1 Running");
  });

  it("restores the page from the URL and clamps it when rows shrink", () => {
    nav.search = "page=2";
    renderList();
    expect(tableIds()).toEqual(["WO-107", "WO-108"]);
    expect(screen.getByText("Showing 7–8 of 8 work orders")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Next" })[0]).toBeDisabled();
  });

  it("clamps an out-of-range page to the last page", () => {
    nav.search = "page=9";
    renderList();
    expect(screen.getByText("Showing 7–8 of 8 work orders")).toBeInTheDocument();
  });

  it("searches immediately, resets to page 1 and mirrors the URL", async () => {
    const user = userEvent.setup();
    nav.search = "page=2";
    renderList();
    await user.type(screen.getByRole("searchbox", { name: "Search by work order ID or product" }), "wo-10");
    expect(tableIds()).toHaveLength(6);
    expect(screen.getByText("Showing 1–6 of 8 work orders")).toBeInTheDocument();
    expect(nav.replace).toHaveBeenLastCalledWith("/work-orders?q=wo-10", { scroll: false });
  });

  it("sorts by column with aria-sort: ascending, descending, then back to urgency", async () => {
    const user = userEvent.setup();
    renderList();
    const due = () => screen.getByRole("columnheader", { name: /Due/ });
    await user.click(within(due()).getByRole("button"));
    expect(due()).toHaveAttribute("aria-sort", "ascending");
    expect(tableIds().slice(0, 3)).toEqual(["WO-102", "WO-104", "WO-105"]);
    await user.click(within(due()).getByRole("button"));
    expect(due()).toHaveAttribute("aria-sort", "descending");
    expect(tableIds().slice(0, 2)).toEqual(["WO-103", "WO-108"]); // both 9 PM; tie broken by urgency
    await user.click(within(due()).getByRole("button"));
    expect(due()).toHaveAttribute("aria-sort", "none");
    expect(tableIds()[0]).toBe("WO-102");

    const priority = screen.getByRole("columnheader", { name: /Priority/ });
    await user.click(within(priority).getByRole("button"));
    expect(tableIds().slice(0, 3)).toEqual(["WO-102", "WO-106", "WO-101"]);
  });

  it("applies the dashboard's exceptions preset and can remove it", async () => {
    const user = userEvent.setup();
    nav.search = "view=exceptions";
    renderList();
    expect(tableIds()).toEqual(["WO-102", "WO-106"]);
    await user.click(screen.getByRole("button", { name: "Show all work orders, not only overdue and delayed" }));
    expect(tableIds()).toHaveLength(6);
  });

  it("shows no-results with a clear action that keeps global filters", async () => {
    const user = userEvent.setup();
    nav.search = "plant=PB&status=Queued";
    renderList();
    expect(screen.getByText("No work orders match")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(tableIds()).toEqual(["WO-102", "WO-107", "WO-108"]);
    expect(nav.replace).toHaveBeenLastCalledWith("/work-orders?plant=PB", { scroll: false });
  });
});

describe("work-order detail and status update", () => {
  function KpiProbe() {
    const { dataset } = useAppData();
    const k = computeKpis(dataset, DEFAULT_FILTERS);
    return <output data-testid="kpi">{`active=${k.activeOrders} delayed=${k.delayedOrders} actual=${k.production.actual}`}</output>;
  }
  const renderDetail = (id: string) => {
    nav.pathname = `/work-orders/${id}`;
    return render(
      <WorkOrderDetailProvider orderId={id}>
        {/* The view renders the (phone) action bar; jsdom has no CSS, so one bar is enough. */}
        <WorkOrderDetailView />
        <KpiProbe />
      </WorkOrderDetailProvider>,
      { wrapper: Providers },
    );
  };
  const history = () => screen.getByRole("region", { name: /Activity History/ });

  it("shows WO-102's overview, delay reason, M04, alerts, operations and quality from the JSON", () => {
    renderDetail("WO-102");
    const overview = screen.getByRole("region", { name: "Order overview" });
    expect(overview).toHaveTextContent("20 of 80 units (25%)");
    expect(overview).toHaveTextContent("Operator: Vikram Shah");
    expect(overview).toHaveTextContent("Overdue");
    expect(screen.getByRole("region", { name: "Current Delay Reason" })).toHaveTextContent("Hydraulic press M04 fault");
    expect(screen.getByRole("button", { name: "Inspect M04" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View AL-001/ })).toHaveAttribute("href", "/alerts?alert=AL-001");
    const ops = screen.getByRole("region", { name: "Operation Sequence" });
    expect(ops).toHaveTextContent("1. Preparation");
    expect(ops).toHaveTextContent("Paused");
    expect(screen.getByRole("region", { name: "Quality Information" })).toHaveTextContent(/Inspected Units\s*20.*Passed Units\s*18.*Rejected Units\s*2/);
  });

  it("rejects a blank delay reason with an accessible error and changes nothing", async () => {
    const user = userEvent.setup();
    renderDetail("WO-102");
    await user.click(screen.getAllByRole("button", { name: "Edit Delay Reason" })[0]!);
    const dialog = screen.getByRole("dialog", { name: "Edit Delay Reason" });
    const reason = within(dialog).getByRole("textbox", { name: /Delay Reason/ });
    expect(reason).toHaveFocus();
    await user.clear(reason);
    await user.type(reason, "   ");
    await user.click(within(dialog).getByRole("button", { name: "Save Changes" }));
    expect(reason).toHaveAttribute("aria-invalid", "true");
    expect(reason).toHaveAccessibleDescription(/Enter a delay reason/);
    expect(reason).toHaveFocus();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("Cancel discards the draft without mutating the record", async () => {
    const user = userEvent.setup();
    renderDetail("WO-102");
    await user.click(screen.getAllByRole("button", { name: "Edit Delay Reason" })[0]!);
    const dialog = screen.getByRole("dialog", { name: "Edit Delay Reason" });
    await user.type(within(dialog).getByRole("textbox", { name: /Delay Reason/ }), " and spare part");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Current Delay Reason" })).toHaveTextContent("Hydraulic press M04 fault");
    expect(screen.getByRole("region", { name: "Current Delay Reason" })).not.toHaveTextContent("spare part");
    expect(history().querySelectorAll("li")).toHaveLength(2);
    // Reopening starts from the saved value again.
    await user.click(screen.getAllByRole("button", { name: "Edit Delay Reason" })[0]!);
    expect(screen.getByRole("textbox", { name: /Delay Reason/ })).toHaveValue("Hydraulic press M04 fault");
  });

  it("saves a new delay reason: history, persistence, toast; quantities unchanged; no-op adds nothing", async () => {
    const user = userEvent.setup();
    renderDetail("WO-102");
    await user.click(screen.getAllByRole("button", { name: "Edit Delay Reason" })[0]!);
    const reason = screen.getByRole("textbox", { name: /Delay Reason/ });
    await user.clear(reason);
    await user.type(reason, "  Awaiting hydraulic seal kit  ");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Current Delay Reason" })).toHaveTextContent("Awaiting hydraulic seal kit");
    const first = history().querySelector("li");
    expect(first).toHaveTextContent("6:00 PM IST");
    expect(first).toHaveTextContent("Delay reason updated");
    expect(first).toHaveTextContent("By Demo supervisor");
    expect(first).toHaveTextContent("Reason: Awaiting hydraulic seal kit");
    expect(first).toHaveTextContent("Previous reason: Hydraulic press M04 fault");
    expect(screen.getByText("WO-102 delay reason updated")).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}").workOrders["WO-102"].delayReason).toBe("Awaiting hydraulic seal kit");
    expect(screen.getByRole("region", { name: "Order overview" })).toHaveTextContent("20 of 80 units (25%)");

    // Saving the same value again is a no-op.
    await user.click(screen.getAllByRole("button", { name: "Edit Delay Reason" })[0]!);
    await user.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(screen.getByText("No changes to save")).toBeInTheDocument();
    expect(history().querySelectorAll("li")).toHaveLength(3);
  });

  it("Delayed → Running clears the active reason, keeps it in history and updates derived counts", async () => {
    const user = userEvent.setup();
    renderDetail("WO-102");
    expect(screen.getByTestId("kpi")).toHaveTextContent("active=3 delayed=1 actual=620");
    await user.click(screen.getByRole("button", { name: "Update Status" }));
    await pickOption(user, screen.getByRole("combobox", { name: /New Status/ }), "Running");
    expect(screen.queryByRole("textbox", { name: /Delay Reason/ })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveTextContent("will be cleared and kept in the activity history");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(screen.queryByRole("region", { name: "Current Delay Reason" })).not.toBeInTheDocument();
    const first = history().querySelector("li");
    expect(first).toHaveTextContent("Status changed: Delayed → Running");
    expect(first).toHaveTextContent("Previous reason: Hydraulic press M04 fault");
    expect(screen.getByTestId("kpi")).toHaveTextContent("active=3 delayed=0 actual=620");
    // The linked machine is untouched: M04 is still a Fault.
    expect(screen.getByRole("region", { name: "Related Machines & Alerts" })).toHaveTextContent("Fault");
  });

  it("Running → Delayed needs a reason; Complete is unavailable before the target (WO-106)", async () => {
    const user = userEvent.setup();
    renderDetail("WO-106");
    expect(screen.getByRole("region", { name: "Order overview" })).toHaveTextContent("Overdue");
    await user.click(screen.getByRole("button", { name: "Update Status" }));
    const select = screen.getByRole("combobox", { name: /New Status/ });
    expect(select).toHaveAccessibleDescription(/Needs 130 completed units \(90 recorded\)/);
    const list = await openSelect(user, select);
    expect(within(list).getByRole("option", { name: "Complete (unavailable)" })).toHaveAttribute("aria-disabled", "true");
    await pickOption(user, select, "Delayed");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(screen.getByRole("textbox", { name: /Delay Reason/ })).toHaveAttribute("aria-invalid", "true");
    await user.type(screen.getByRole("textbox", { name: /Delay Reason/ }), "Bracket die change");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(screen.getByRole("region", { name: "Current Delay Reason" })).toHaveTextContent("Bracket die change");
    expect(screen.getByText("WO-106 is now Delayed")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Order overview" })).toHaveTextContent("90 of 130 units");
  });

  it("keeps Complete final: Update Status is disabled with a reason (WO-104)", () => {
    renderDetail("WO-104");
    const button = screen.getByRole("button", { name: "Update Status" });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription(/Complete orders are final/);
    expect(screen.queryByRole("button", { name: "Edit Delay Reason" })).not.toBeInTheDocument();
  });

  it("states when an order is outside the current filters and offers an explicit switch", () => {
    nav.search = "plant=PA";
    renderDetail("WO-102");
    const note = screen.getByRole("note");
    expect(note).toHaveTextContent("WO-102 belongs to Plant B · Shift A · 22 December 2026");
    expect(within(note).getByRole("link", { name: "Switch filters to this context" })).toHaveAttribute(
      "href",
      "/work-orders/WO-102?plant=PB&shift=S1",
    );
  });
});
