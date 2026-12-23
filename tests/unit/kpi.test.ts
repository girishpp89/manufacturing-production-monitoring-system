import { describe, expect, it } from "vitest";
import seedJson from "../../data/Production_Monitoring_Mock_Data.json";
import { DEFAULT_FILTERS, type GlobalFilters } from "@/lib/filters";
import { seed } from "@/lib/seed";
import type { Dataset, ExpectedKpi, WorkOrder } from "@/types/domain";
import { compareAlerts, sortAlerts } from "@/utils/alerts";
import { formatDateTime, formatPercent, formatTime, roundHalfUp } from "@/utils/format";
import {
  availability,
  computeKpis,
  contextReference,
  isOverdue,
  machineStates,
  ordersInScope,
  plantSummaries,
  productionTotals,
  productionTrend,
} from "@/utils/kpi";
import { paginate } from "@/utils/pagination";
import { compareByUrgency, compareMachineStates, sortWorkOrders } from "@/utils/sorting";
import { referenceTime, simulatedTime, toEpoch, toOffsetIso } from "@/utils/time";

// expectedKpis is the testing oracle from the JSON; the app never reads it at runtime.
const expected = seedJson.expectedKpis as unknown as Record<string, ExpectedKpi> & { trendAllPlantsAllShifts: ExpectedKpi[] };

function asExpected(dataset: Dataset, filters: GlobalFilters): ExpectedKpi {
  const k = computeKpis(dataset, filters);
  return {
    planned: k.production.planned,
    completed: k.production.actual,
    rejected: k.production.rejected,
    good: k.production.good,
    shortfall: k.production.shortfall,
    achievementPct: roundHalfUp(k.production.achievementPct ?? NaN),
    rejectionPct: roundHalfUp(k.production.rejectionPct ?? NaN),
    activeOrders: k.activeOrders,
    overdueOrders: k.overdueOrderIds.length,
    totalMachines: k.machines.observed,
    availableMachines: k.machines.available,
    availabilityPct: roundHalfUp(k.machines.availabilityPct ?? NaN),
    unacknowledgedAlerts: k.unacknowledgedAlerts,
  };
}

const order = (patch: Partial<WorkOrder>): WorkOrder => ({ ...seed.workOrders[0]!, ...patch });

describe("expectedKpis oracle", () => {
  it.each([
    ["allPlantsAllShifts", DEFAULT_FILTERS],
    ["plantA", { ...DEFAULT_FILTERS, plantId: "PA" }],
    ["plantB", { ...DEFAULT_FILTERS, plantId: "PB" }],
    ["shiftA", { ...DEFAULT_FILTERS, shiftId: "S1" }],
    ["shiftB", { ...DEFAULT_FILTERS, shiftId: "S2" }],
  ] as const)("%s", (key, filters) => {
    expect(asExpected(seed, filters)).toEqual(expected[key]);
  });

  it.each(expected.trendAllPlantsAllShifts.map((entry) => [entry.date!, entry] as const))("trend date %s", (date, entry) => {
    expect({ date, ...asExpected(seed, { ...DEFAULT_FILTERS, date }) }).toEqual(entry);
  });

  it("default trend has the three dates up to 22 Dec with planned/actual", () => {
    expect(productionTrend(seed, DEFAULT_FILTERS).map((p) => [p.date, p.planned, p.actual])).toEqual([
      ["2026-12-20", 760, 685],
      ["2026-12-21", 800, 745],
      ["2026-12-22", 800, 620],
    ]);
  });
});

describe("baseline details (CLAUDE.md §7)", () => {
  it("default context: active WO-101/102/106, overdue WO-102 and WO-106, machine mix", () => {
    const k = computeKpis(seed, DEFAULT_FILTERS);
    const active = ordersInScope(seed.workOrders, DEFAULT_FILTERS).filter((o) => o.status === "Running" || o.status === "Delayed");
    expect(active.map((o) => o.id).sort()).toEqual(["WO-101", "WO-102", "WO-106"]);
    expect(k.overdueOrderIds.sort()).toEqual(["WO-102", "WO-106"]);
    expect(k.machines.byStatus).toEqual({ Running: 3, Idle: 1, Fault: 1, Maintenance: 1 });
    expect(k.reference.at).toBe("2026-12-22T18:00:00+05:30");
  });

  it("WO-106 is overdue while still Running", () => {
    const wo106 = seed.workOrders.find((o) => o.id === "WO-106")!;
    expect(wo106.status).toBe("Running");
    expect(isOverdue(wo106, contextReference(seed, DEFAULT_FILTERS).epoch)).toBe(true);
  });

  it("plant summaries respect the shift scope", () => {
    const all = plantSummaries(seed, DEFAULT_FILTERS).map((p) => [p.plant.id, p.totals.planned, p.totals.actual, p.totals.rejected]);
    expect(all).toEqual([
      ["PA", 500, 380, 12],
      ["PB", 300, 240, 5],
    ]);
    expect(plantSummaries(seed, { ...DEFAULT_FILTERS, plantId: "PB" }).map((p) => p.plant.id)).toEqual(["PB"]);
  });

  it("availability: Plant A 3/3, Plant B 1/3", () => {
    expect(availability(machineStates(seed, { ...DEFAULT_FILTERS, plantId: "PA" }))).toMatchObject({ available: 3, observed: 3 });
    expect(availability(machineStates(seed, { ...DEFAULT_FILTERS, plantId: "PB" }))).toMatchObject({ available: 1, observed: 3 });
  });
});

describe("production totals and edge cases", () => {
  it("returns null (N/A) instead of NaN when nothing is planned or produced", () => {
    const totals = productionTotals([]);
    expect(totals).toMatchObject({ planned: 0, actual: 0, achievementPct: null, rejectionPct: null });
    expect(formatPercent(totals.achievementPct)).toBe("N/A");
    const queued = productionTotals([order({ targetUnits: 60, completedUnits: 0, rejectedUnits: 0 })]);
    expect(queued.achievementPct).toBe(0);
    expect(queued.rejectionPct).toBeNull();
  });

  it("includes rejected units in actual and never subtracts them twice", () => {
    const totals = productionTotals([order({ targetUnits: 100, completedUnits: 80, rejectedUnits: 3 })]);
    expect(totals).toMatchObject({ actual: 80, rejected: 3, good: 77, shortfall: 20, achievementPct: 80 });
    expect(totals.rejectionPct).toBeCloseTo(3.75);
  });

  it("over-target gives a negative shortfall and >100% achievement", () => {
    const totals = productionTotals([order({ targetUnits: 50, completedUnits: 60, rejectedUnits: 0 })]);
    expect(totals.shortfall).toBe(-10);
    expect(totals.achievementPct).toBe(120);
  });

  it("an empty scope keeps zero counts and null percentages", () => {
    const k = computeKpis(seed, { plantId: "PA", shiftId: null, date: "2026-12-19" });
    expect(k.production.orderCount).toBe(0);
    expect(k.production.achievementPct).toBeNull();
    expect(k.machines).toMatchObject({ observed: 0, unobserved: 3, availabilityPct: null });
  });
});

describe("overdue rule", () => {
  const reference = toEpoch("2026-12-22T18:00:00+05:30");

  it("requires dueAt strictly before the reference", () => {
    expect(isOverdue(order({ status: "Running", dueAt: "2026-12-22T18:00:00+05:30", completedUnits: 1, targetUnits: 2 }), reference)).toBe(false);
    expect(isOverdue(order({ status: "Running", dueAt: "2026-12-22T17:59:00+05:30", completedUnits: 1, targetUnits: 2 }), reference)).toBe(true);
  });

  it("compares offset-aware instants (12:31 UTC = 18:01 IST is not before 18:00 IST)", () => {
    expect(isOverdue(order({ status: "Running", dueAt: "2026-12-22T12:31:00Z", completedUnits: 1, targetUnits: 2 }), reference)).toBe(false);
    expect(isOverdue(order({ status: "Running", dueAt: "2026-12-22T12:29:00+05:30", completedUnits: 1, targetUnits: 2 }), reference)).toBe(true);
  });

  it("excludes Complete orders and orders that reached target", () => {
    const past = "2026-12-22T08:00:00+05:30";
    expect(isOverdue(order({ status: "Complete", dueAt: past, completedUnits: 50, targetUnits: 50 }), reference)).toBe(false);
    expect(isOverdue(order({ status: "Running", dueAt: past, completedUnits: 50, targetUnits: 50 }), reference)).toBe(false);
    expect(isOverdue(order({ status: "Queued", dueAt: past, completedUnits: 0, targetUnits: 50 }), reference)).toBe(true);
  });
});

describe("demo reference clock", () => {
  const offset = "+05:30";

  it("uses the latest snapshot for the date and shift, independent of plant", () => {
    expect(referenceTime(seed.machineSnapshots, seed.shifts, "2026-12-22", null, offset).at).toBe("2026-12-22T18:00:00+05:30");
    expect(referenceTime(seed.machineSnapshots, seed.shifts, "2026-12-22", "S1", offset).at).toBe("2026-12-22T14:00:00+05:30");
    expect(referenceTime(seed.machineSnapshots, seed.shifts, "2026-12-21", null, offset).at).toBe("2026-12-21T22:00:00+05:30");
  });

  it("falls back to the shift end when a date has no snapshot", () => {
    expect(referenceTime([], seed.shifts, "2026-12-23", "S1", offset)).toMatchObject({ at: "2026-12-23T14:00:00+05:30", source: "shift-end" });
    expect(referenceTime([], seed.shifts, "2026-12-23", null, offset).at).toBe("2026-12-23T22:00:00+05:30");
  });

  it("formats simulated times in the plant offset and steps after the last event", () => {
    expect(toOffsetIso(toEpoch("2026-12-22T12:30:00Z"), offset)).toBe("2026-12-22T18:00:00+05:30");
    const ref = toEpoch("2026-12-22T18:00:00+05:30");
    expect(simulatedTime([toEpoch("2026-12-22T14:00:00+05:30")], ref, offset)).toBe("2026-12-22T18:00:00+05:30");
    expect(simulatedTime([ref], ref, offset)).toBe("2026-12-22T18:01:00+05:30");
  });
});

describe("machine snapshots", () => {
  it("All Shifts takes the latest snapshot per machine instead of summing", () => {
    const states = machineStates(seed, DEFAULT_FILTERS);
    expect(states).toHaveLength(6);
    expect(states.every((s) => s.snapshot?.shiftId === "S2")).toBe(true);
    expect(states.find((s) => s.machine.id === "M04")?.snapshot?.status).toBe("Fault");
  });

  it("a selected shift uses that shift's snapshot", () => {
    const states = machineStates(seed, { ...DEFAULT_FILTERS, shiftId: "S1" });
    expect(states.every((s) => s.snapshot?.observedAt === "2026-12-22T14:00:00+05:30")).toBe(true);
  });

  it("orders exceptions first: Fault, Maintenance, Idle, Running, then unobserved", () => {
    const sorted = [...machineStates(seed, DEFAULT_FILTERS)].sort(compareMachineStates).map((s) => s.machine.id);
    expect(sorted).toEqual(["M04", "M05", "M03", "M01", "M02", "M06"]);
    const withMissing = [...machineStates(seed, DEFAULT_FILTERS), { machine: { id: "M00", name: "x", plantId: "PA", lineId: "A-L1" }, snapshot: null }];
    expect(withMissing.sort(compareMachineStates).at(-1)?.machine.id).toBe("M00");
  });
});

describe("work-order sorting", () => {
  const reference = contextReference(seed, DEFAULT_FILTERS).epoch;
  const today = ordersInScope(seed.workOrders, DEFAULT_FILTERS);

  it("urgency order puts overdue/delayed first, then priority, due, id", () => {
    const sorted = [...today].sort(compareByUrgency(reference));
    expect(sorted.slice(0, 4).map((o) => o.id)).toEqual(["WO-102", "WO-106", "WO-101", "WO-103"]);
    expect(sorted.slice(4).every((o) => o.status === "Complete")).toBe(true);
  });

  it("priority sorts Urgent > High > Normal, not alphabetically", () => {
    const ids = sortWorkOrders(today, "priority", "ascending", reference).map((o) => o.priority);
    expect(ids.indexOf("Urgent")).toBeLessThan(ids.indexOf("High"));
    expect(ids.lastIndexOf("High")).toBeLessThan(ids.indexOf("Normal"));
    expect(sortWorkOrders(today, "priority", "descending", reference)[0]?.priority).toBe("Normal");
  });

  it("due date and progress compare numerically", () => {
    const due = sortWorkOrders(today, "dueAt", "ascending", reference).map((o) => toEpoch(o.dueAt));
    expect(due).toEqual([...due].sort((a, b) => a - b));
    const progress = sortWorkOrders(today, "progress", "descending", reference).map((o) => o.completedUnits / o.targetUnits);
    expect(progress).toEqual([...progress].sort((a, b) => b - a));
  });

  it("is deterministic for equal keys", () => {
    const once = sortWorkOrders(today, "status", "ascending", reference).map((o) => o.id);
    const twice = sortWorkOrders([...today].reverse(), "status", "ascending", reference).map((o) => o.id);
    expect(once).toEqual(twice);
  });
});

describe("pagination", () => {
  const items = Array.from({ length: 8 }, (_, i) => i + 1);

  it("slices with accurate ranges", () => {
    expect(paginate(items, 1, 6)).toMatchObject({ items: [1, 2, 3, 4, 5, 6], page: 1, pageCount: 2, start: 1, end: 6 });
    expect(paginate(items, 2, 6)).toMatchObject({ items: [7, 8], start: 7, end: 8 });
  });

  it("clamps out-of-range pages and handles empty lists", () => {
    expect(paginate(items, 5, 6).page).toBe(2);
    expect(paginate(items, 0, 6).page).toBe(1);
    expect(paginate([], 3, 6)).toMatchObject({ items: [], page: 1, pageCount: 1, start: 0, end: 0 });
  });
});

describe("alerts", () => {
  it("orders unacknowledged by severity then oldest first: AL-001, AL-002, AL-004, AL-003", () => {
    expect(sortAlerts(seed.alerts).map((a) => a.id)).toEqual(["AL-001", "AL-002", "AL-004", "AL-003"]);
    expect(compareAlerts(seed.alerts[0]!, seed.alerts[0]!)).toBe(0);
  });
});

describe("formatting", () => {
  it("rounds half-up and trims trailing zeros", () => {
    expect(formatPercent(77.5)).toBe("77.5%");
    expect(formatPercent(76)).toBe("76%");
    expect(formatPercent((4 / 6) * 100)).toBe("66.67%");
    expect(formatPercent((17 / 620) * 100)).toBe("2.74%");
    expect(roundHalfUp(1.005)).toBe(1.01);
    expect(formatPercent(Number.NaN)).toBe("N/A");
  });

  it("shows times in plant time regardless of the runner's zone", () => {
    expect(formatTime("2026-12-22T11:45:00+05:30")).toBe("11:45 AM");
    expect(formatTime("2026-12-22T06:15:00Z")).toBe("11:45 AM");
    expect(formatDateTime("2026-12-22T12:30:00+05:30")).toBe("22 Dec, 12:30 PM");
    expect(formatDateTime("2026-12-22T12:30:00+05:30", true)).toBe("22 Dec 2026, 12:30 PM");
  });
});
