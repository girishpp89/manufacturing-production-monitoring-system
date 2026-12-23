import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { ToastProvider } from "@/components/feedback/Toast";
import { AppDataProvider } from "@/context/AppDataProvider";
import { DEFAULT_FILTERS } from "@/lib/filters";
import { seed } from "@/lib/seed";
import { FLOOR, fitText, layoutPlantFloor, sortPlantsByExceptions } from "@/utils/floor-layout";
import { machineStates } from "@/utils/kpi";

const nav = vi.hoisted(() => ({
  pathname: "/",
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
  nav.pathname = "/";
  nav.search = "";
  nav.push.mockReset();
  nav.replace.mockReset();
  nav.back.mockReset();
});

function Providers({ children }: { children: ReactNode }) {
  return (
    <AppDataProvider>
      <ToastProvider>{children}</ToastProvider>
    </AppDataProvider>
  );
}

const renderDashboard = () => render(<DashboardView />, { wrapper: Providers });

/** Value text of a KPI (dd) by its full label. */
function kpi(label: string): string {
  const grid = document.querySelector<HTMLElement>('dl[aria-label="Operational snapshot"]');
  if (!grid) throw new Error("KPI grid not rendered");
  const dt = [...grid.querySelectorAll("dt")].find((term) => term.textContent?.includes(label));
  if (!dt) throw new Error(`No KPI ${label}`);
  return dt.parentElement?.querySelector("dd")?.textContent ?? "";
}

describe("floor layout", () => {
  const states = machineStates(seed, DEFAULT_FILTERS);
  const linesB = seed.lines.filter((l) => l.plantId === "PB");
  const statesB = states.filter((s) => s.machine.plantId === "PB");

  it("uses two columns from 440px and one below, keeping lines grouped", () => {
    const wide = layoutPlantFloor(linesB, statesB, 520);
    expect(wide.columns).toBe(2);
    expect(wide.lines.map((l) => [l.line.id, l.nodes.map((n) => n.state.machine.id)])).toEqual([
      ["B-L1", ["M04", "M05"]],
      ["B-L2", ["M06"]],
    ]);
    expect(wide.lines[0]!.connectors).toHaveLength(1);
    const narrow = layoutPlantFloor(linesB, statesB, 300);
    expect(narrow.columns).toBe(1);
    expect(narrow.lines[0]!.connectors).toHaveLength(0);
    expect(narrow.height).toBeGreaterThan(wide.height);
  });

  it("keeps nodes inside the measured width", () => {
    for (const width of [240, 300, 439, 440, 600, 1000]) {
      const layout = layoutPlantFloor(linesB, statesB, width);
      for (const node of layout.lines.flatMap((l) => l.nodes)) {
        expect(node.x).toBeGreaterThanOrEqual(FLOOR.padX);
        expect(node.x + node.width).toBeLessThanOrEqual(layout.width - FLOOR.padX + 0.001);
      }
    }
  });

  it("puts the plant with faults first and truncates long text", () => {
    expect(sortPlantsByExceptions(seed.plants, states).map((p) => p.id)).toEqual(["PB", "PA"]);
    expect(fitText("Hydraulic pressure fault; inspection required", 100, 6.4)).toMatch(/…$/);
    expect(fitText("Operating normally", 300, 6.4)).toBe("Operating normally");
  });
});

describe("DashboardView", () => {
  // The trend chart is a lazily loaded chunk (next/dynamic). Load Recharts once up front so
  // its module transform doesn't count against the first test's time limit.
  beforeAll(async () => {
    await import("@/components/dashboard/TrendChart");
  });

  it("shows the baseline KPIs from the calculation engine", async () => {
    renderDashboard();
    expect(kpi("Production Shortfall")).toContain("180");
    expect(kpi("Production Shortfall")).toContain("22.5% behind 800 planned");
    expect(kpi("Overdue Orders")).toContain("WO-102, WO-106");
    expect(kpi("Machine Availability")).toContain("4/6");
    expect(kpi("Machine Availability")).toContain("66.67% avail.");
    expect(kpi("Quality Rejection")).toContain("2.74%");
    expect(kpi("Quality Rejection")).toContain("Plant A: 12 · Plant B: 5");
    expect(kpi("Planned Production")).toContain("800");
    expect(kpi("Actual Production")).toContain("620");
    expect(kpi("Target Achievement")).toContain("77.5%");
    expect(kpi("Active Work Orders")).toContain("2 Running · 1 Delayed");
  });

  it("recomputes every panel for Plant B", () => {
    nav.search = "plant=PB";
    renderDashboard();
    expect(kpi("Production Shortfall")).toContain("60");
    expect(kpi("Machine Availability")).toContain("1/3");
    expect(kpi("Quality Rejection")).toContain("5 rejected of 240 produced");
    const overview = screen.getByRole("region", { name: "Plant-Wise Production Overview" });
    expect(within(overview).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Plant B"]);
    const alerts = screen.getByRole("region", { name: "Priority Alerts" });
    expect(within(alerts).getByText("2 unacknowledged")).toBeInTheDocument();
  });

  it("lists recent orders by urgency and alerts by severity", () => {
    renderDashboard();
    const table = screen.getByRole("table", { name: /work orders by urgency/ });
    const ids = within(table)
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("cell")[0]?.textContent);
    expect(ids).toEqual(["WO-102", "WO-106", "WO-101", "WO-103"]);
    const alerts = screen.getByRole("region", { name: "Priority Alerts" });
    expect(within(alerts).getAllByRole("listitem").map((li) => li.textContent?.match(/AL-\d+/)?.[0])).toEqual(["AL-001", "AL-002", "AL-004"]);
  });

  it("selects a machine node with the keyboard (opens ?machine=)", async () => {
    const user = userEvent.setup();
    renderDashboard();
    const node = await screen.findByRole("button", { name: /^M04 Hydraulic Press, Fault/ });
    node.focus();
    await user.keyboard("{Enter}");
    expect(nav.push).toHaveBeenCalledWith("/?machine=M04", { scroll: false });
    await user.keyboard(" ");
    expect(nav.push).toHaveBeenCalledTimes(2);
  });

  it("shows the inspection drawer with linked order and alert", () => {
    nav.search = "machine=M04";
    renderDashboard();
    const drawer = screen.getByRole("dialog", { name: "Hydraulic Press" });
    expect(within(drawer).getByText("Hydraulic pressure fault; inspection required")).toBeInTheDocument();
    expect(within(drawer).getByRole("link", { name: /Open WO-102/ })).toHaveAttribute("href", "/work-orders/WO-102");
    expect(within(drawer).getByRole("link", { name: /View AL-001 in Alerts/ })).toHaveAttribute("href", "/alerts?alert=AL-001");
    expect(within(drawer).queryByRole("button", { name: /start|stop|reset machine/i })).not.toBeInTheDocument();
  });

  it("labels a machine outside the plant filter instead of switching the filter", () => {
    nav.search = "plant=PA&machine=M04";
    renderDashboard();
    expect(screen.getByRole("note")).toHaveTextContent("M04 is in Plant B. Your filter shows Plant A");
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("acknowledges AL-001 only after confirmation; M04 stays Fault", async () => {
    const user = userEvent.setup();
    renderDashboard();
    await user.click(screen.getByRole("button", { name: "Acknowledge AL-001" }));
    const dialog = screen.getByRole("dialog", { name: "Acknowledge AL-001?" });
    expect(dialog).toHaveTextContent("does not resolve the M04 fault");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("3 unacknowledged")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Acknowledge AL-001" }));
    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Confirm Acknowledgement" }));
    });
    await waitFor(() => expect(screen.getByText("2 unacknowledged")).toBeInTheDocument());
    expect(await screen.findByText("AL-001 acknowledged")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /^M04 Hydraulic Press, Fault/ })).toBeInTheDocument();
    expect(kpi("Active Work Orders")).toContain("1 Delayed");
  });

  it("offers the trend as a data table", async () => {
    const user = userEvent.setup();
    renderDashboard();
    await user.click(screen.getByRole("button", { name: "Show data table" }));
    const table = screen.getByRole("table", { name: /Planned vs actual units by date/ });
    expect(within(table).getAllByRole("row").slice(1).map((r) => r.textContent)).toEqual([
      "20 Dec 202676068590.13%",
      "21 Dec 202680074593.13%",
      "22 Dec 202680062077.5%",
    ]);
  });
});
