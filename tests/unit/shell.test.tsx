import { act, render as rtlRender, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { AppDataProvider } from "@/context/AppDataProvider";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PageHeader } from "@/components/layout/PageHeader";
import { PrimaryNav } from "@/components/layout/PrimaryNav";
import {
  activeFilterCount,
  applyGlobalFilters,
  DEFAULT_FILTERS,
  describeFilters,
  hrefWithGlobalFilters,
  isDefaultFilters,
  parseGlobalFilters,
} from "@/lib/filters";
import { seed, seedDates } from "@/lib/seed";
import { countUnacknowledgedAlerts } from "@/utils/alerts";
import { formatCalendarDate } from "@/utils/format";
import { pickOption } from "./select-helpers";

// Controllable stand-in for the App Router navigation hooks.
const nav = vi.hoisted(() => ({
  pathname: "/",
  search: "",
  replace: vi.fn<(href: string, options?: { scroll?: boolean }) => void>(),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
  useRouter: () => ({ replace: nav.replace, push: vi.fn(), back: vi.fn(), prefetch: vi.fn(), refresh: vi.fn() }),
}));

// Shell components read alert state from the shared data provider.
const render = (ui: ReactElement) => rtlRender(ui, { wrapper: AppDataProvider });

beforeEach(() => {
  nav.pathname = "/";
  nav.search = "";
  nav.replace.mockReset();
});

describe("global filter helpers", () => {
  it("defaults to All Plants / All Shifts / seed default date", () => {
    const { filters, invalid } = parseGlobalFilters(new URLSearchParams());
    expect(filters).toEqual({ plantId: null, shiftId: null, date: "2026-12-22" });
    expect(invalid).toEqual([]);
    expect(isDefaultFilters(filters)).toBe(true);
  });

  it("offers only the production dates present in the seed", () => {
    expect(seedDates).toEqual(["2026-12-20", "2026-12-21", "2026-12-22"]);
  });

  it("parses valid values and reports invalid ones without using them", () => {
    const parsed = parseGlobalFilters(new URLSearchParams("plant=PB&shift=S9&date=2027-01-01"));
    expect(parsed.filters).toEqual({ plantId: "PB", shiftId: null, date: "2026-12-22" });
    expect(parsed.invalid).toEqual([
      { param: "shift", value: "S9" },
      { param: "date", value: "2027-01-01" },
    ]);
  });

  it("serialises only non-default values and keeps module-local params", () => {
    const next = applyGlobalFilters(new URLSearchParams("q=WO-102&plant=PX"), { plantId: "PA", shiftId: null, date: "2026-12-21" });
    expect(next.toString()).toBe("q=WO-102&plant=PA&date=2026-12-21");
    expect(applyGlobalFilters(new URLSearchParams("plant=PA"), DEFAULT_FILTERS).toString()).toBe("");
  });

  it("builds module links with only the global filters", () => {
    expect(hrefWithGlobalFilters("/alerts", DEFAULT_FILTERS)).toBe("/alerts");
    expect(hrefWithGlobalFilters("/alerts", { plantId: "PB", shiftId: "S1", date: "2026-12-22" })).toBe("/alerts?plant=PB&shift=S1");
  });

  it("counts filters changed from default and describes the context", () => {
    const filters = { plantId: "PA", shiftId: "S2", date: "2026-12-20" };
    expect(activeFilterCount(filters)).toBe(3);
    expect(describeFilters(DEFAULT_FILTERS)).toBe("All Plants · All Shifts · 22 December 2026");
    expect(describeFilters(filters, "short")).toBe("Plant A · Shift B · 20 Dec");
  });

  it("formats calendar dates without shifting the day", () => {
    expect(formatCalendarDate("2026-12-22")).toBe("22 December 2026");
    expect(formatCalendarDate("2026-12-22", "medium")).toBe("22 Dec 2026");
    expect(formatCalendarDate("not-a-date")).toBe("not-a-date");
  });
});

describe("unacknowledged alert count (seed state)", () => {
  // Baseline from CLAUDE.md §7: all 3, Plant A 1, Plant B 2, Shift A 2, Shift B 1.
  it.each([
    [DEFAULT_FILTERS, 3],
    [{ ...DEFAULT_FILTERS, plantId: "PA" }, 1],
    [{ ...DEFAULT_FILTERS, plantId: "PB" }, 2],
    [{ ...DEFAULT_FILTERS, shiftId: "S1" }, 2],
    [{ ...DEFAULT_FILTERS, shiftId: "S2" }, 1],
    [{ ...DEFAULT_FILTERS, date: "2026-12-21" }, 0],
  ])("%o → %i", (filters, expected) => {
    expect(countUnacknowledgedAlerts(seed.alerts, filters)).toBe(expected);
  });
});

describe("PrimaryNav", () => {
  it("is one landmark with the active page marked and the alert count in the name", () => {
    nav.pathname = "/work-orders/WO-102";
    nav.search = "plant=PB";
    render(<PrimaryNav />);
    const primary = screen.getByRole("navigation", { name: "Primary" });
    expect(within(primary).getByRole("link", { name: "Work Orders" })).toHaveAttribute("aria-current", "page");
    expect(within(primary).getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
    const alerts = within(primary).getByRole("link", { name: "Alerts, 2 unacknowledged" });
    // Links keep the global filters.
    expect(alerts).toHaveAttribute("href", "/alerts?plant=PB");
  });

  it("omits the count when nothing is unacknowledged in scope", () => {
    nav.search = "date=2026-12-20";
    render(<PrimaryNav />);
    expect(screen.getByRole("link", { name: "Alerts" })).toHaveAttribute("href", "/alerts?date=2026-12-20");
  });
});

describe("PageHeader", () => {
  it("renders one h1, the bell, the filter context and a Filters button reflecting the URL", async () => {
    const user = userEvent.setup();
    nav.search = "shift=S1";
    render(<PageHeader title="Production Dashboard" shortTitle="Dashboard" description="Live snapshot" />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Alerts, 2 unacknowledged in this context" })).toHaveAttribute("href", "/alerts?shift=S1");
    expect(screen.getAllByText("Shift A").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Filters, 1 changed from default" }));
    const drawer = screen.getByRole("dialog", { name: "Filters" });
    expect(within(drawer).getByRole("combobox", { name: /Shift/ })).toHaveAttribute("data-value", "S1");
    expect(within(drawer).getByRole("button", { name: "Reset" })).toBeEnabled();
  });

  it("keeps local list parameters when filters are applied and when reset", async () => {
    const user = userEvent.setup();
    nav.pathname = "/machines";
    nav.search = "q=press&plant=PA&date=2026-12-21";
    render(<PageHeader title="Machine Overview" />);
    await user.click(screen.getByRole("button", { name: /^Filters/ }));
    const drawer = screen.getByRole("dialog", { name: "Filters" });
    await user.click(within(drawer).getByRole("button", { name: "Reset" }));
    expect(within(drawer).getByRole("button", { name: "Reset" })).toBeDisabled();
    await user.click(within(drawer).getByRole("button", { name: "Apply filters" }));
    expect(nav.replace).toHaveBeenLastCalledWith("/machines?q=press", { scroll: false });
  });

  it("filter drawer stages changes: close discards, Apply commits", async () => {
    const user = userEvent.setup();
    render(<PageHeader title="Production Dashboard" />);

    await user.click(screen.getByRole("button", { name: "Filters" }));
    const sheet = screen.getByRole("dialog", { name: "Filters" });
    await pickOption(user, within(sheet).getByRole("combobox", { name: "Plant" }), "PB");
    await user.click(within(sheet).getByRole("button", { name: "Close" }));
    expect(nav.replace).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Filters" }));
    const reopened = screen.getByRole("dialog", { name: "Filters" });
    expect(within(reopened).getByRole("combobox", { name: "Plant" })).toHaveAttribute("data-value", "");
    await pickOption(user, within(reopened).getByRole("combobox", { name: /Shift/ }), "S2");
    await user.click(within(reopened).getByRole("button", { name: "Apply filters" }));
    expect(nav.replace).toHaveBeenLastCalledWith("/?shift=S2", { scroll: false });
  });

  it("reports ignored filter values from a shared link", () => {
    nav.search = "plant=PZ";
    render(<PageHeader title="Production Dashboard" />);
    expect(screen.getByRole("status")).toHaveTextContent("plant=PZ");
  });

  it("detail variant shows a back link with filters and no filter controls", async () => {
    nav.search = "plant=PA";
    await act(async () => {
      render(<PageHeader title="WO-102" back={{ href: "/work-orders", label: "Back to Work Orders" }} showFilters={false} />);
    });
    expect(screen.getByRole("link", { name: "Back to Work Orders" })).toHaveAttribute("href", "/work-orders?plant=PA");
    expect(screen.queryByRole("group", { name: "Global filters" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Filters" })).not.toBeInTheDocument();
  });
});
