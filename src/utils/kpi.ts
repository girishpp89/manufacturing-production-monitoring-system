// KPI engine (CLAUDE.md §7). Pure functions over a Dataset and the global filters.
// All aggregation uses raw numbers; rounding happens only in utils/format.ts.
import type { GlobalFilters } from "@/lib/filters";
import type { Dataset, Machine, MachineSnapshot, Plant, WorkOrder } from "@/types/domain";
import type { MachineStatus } from "@/types/status";
import { countUnacknowledgedAlerts } from "./alerts";
import { offsetOf, referenceTime, toEpoch, type ReferenceTime } from "./time";

// ── Scope ──────────────────────────────────────────────────────────────────────

/** Orders whose production date, plant and assigned shift match the filters. */
export function ordersInScope(orders: readonly WorkOrder[], filters: GlobalFilters): WorkOrder[] {
  return orders.filter(
    (order) =>
      order.productionDate === filters.date &&
      (filters.plantId === null || order.plantId === filters.plantId) &&
      (filters.shiftId === null || order.shiftId === filters.shiftId),
  );
}

/** Reference ("demo now") for the filter context. See utils/time.ts. */
export function contextReference(dataset: Dataset, filters: Pick<GlobalFilters, "date" | "shiftId">): ReferenceTime {
  return referenceTime(dataset.machineSnapshots, dataset.shifts, filters.date, filters.shiftId, offsetOf(dataset.metadata.defaultReferenceAt));
}

// ── Orders ─────────────────────────────────────────────────────────────────────

/**
 * Overdue is derived, not a status: not Complete, below target, and due strictly before
 * the reference time. A Running or Delayed order can also be overdue.
 */
export function isOverdue(order: WorkOrder, referenceEpoch: number): boolean {
  return order.status !== "Complete" && order.completedUnits < order.targetUnits && toEpoch(order.dueAt) < referenceEpoch;
}

/** Active = Running + Delayed (Queued and Complete excluded). */
export function isActive(order: WorkOrder): boolean {
  return order.status === "Running" || order.status === "Delayed";
}

/** Completed share of target, 0–100+ (null when the target is 0). */
export function orderProgressPct(order: WorkOrder): number | null {
  return order.targetUnits === 0 ? null : (order.completedUnits / order.targetUnits) * 100;
}

export interface ProductionTotals {
  orderCount: number;
  planned: number;
  /** Units produced, including rejected units. */
  actual: number;
  rejected: number;
  good: number;
  /** planned − actual; negative means over target. */
  shortfall: number;
  /** actual / planned × 100; null when nothing was planned. */
  achievementPct: number | null;
  /** rejected / actual × 100; null when nothing was produced. */
  rejectionPct: number | null;
}

export function productionTotals(orders: readonly WorkOrder[]): ProductionTotals {
  let planned = 0;
  let actual = 0;
  let rejected = 0;
  for (const order of orders) {
    planned += order.targetUnits;
    actual += order.completedUnits;
    rejected += order.rejectedUnits;
  }
  return {
    orderCount: orders.length,
    planned,
    actual,
    rejected,
    good: actual - rejected,
    shortfall: planned - actual,
    achievementPct: planned === 0 ? null : (actual / planned) * 100,
    rejectionPct: actual === 0 ? null : (rejected / actual) * 100,
  };
}

// ── Machines ───────────────────────────────────────────────────────────────────

export interface MachineState {
  machine: Machine;
  /** Snapshot used for this context, or null when the machine was not observed. */
  snapshot: MachineSnapshot | null;
}

/**
 * One state per machine in the plant scope. With a shift selected, that shift's snapshot;
 * with All Shifts, the latest snapshot of the date (never a sum across shifts).
 */
export function machineStates(dataset: Dataset, filters: GlobalFilters): MachineState[] {
  return dataset.machines
    .filter((machine) => filters.plantId === null || machine.plantId === filters.plantId)
    .map((machine) => {
      let latest: MachineSnapshot | null = null;
      for (const snapshot of dataset.machineSnapshots) {
        if (snapshot.machineId !== machine.id || snapshot.date !== filters.date) continue;
        if (filters.shiftId !== null && snapshot.shiftId !== filters.shiftId) continue;
        if (!latest || toEpoch(snapshot.observedAt) > toEpoch(latest.observedAt)) latest = snapshot;
      }
      return { machine, snapshot: latest };
    });
}

export interface Availability {
  /** Machines in plant scope. */
  total: number;
  /** Machines with a snapshot in this context (the availability denominator). */
  observed: number;
  /** In scope but not observed: shown as "No data", never counted as Idle. */
  unobserved: number;
  /** Running + Idle. */
  available: number;
  byStatus: Record<MachineStatus, number>;
  /** available / observed × 100; null when nothing was observed. Snapshot availability, not uptime or OEE. */
  availabilityPct: number | null;
}

export function availability(states: readonly MachineState[]): Availability {
  const byStatus: Record<MachineStatus, number> = { Fault: 0, Maintenance: 0, Idle: 0, Running: 0 };
  let observed = 0;
  for (const { snapshot } of states) {
    if (!snapshot) continue;
    observed += 1;
    byStatus[snapshot.status] += 1;
  }
  const available = byStatus.Running + byStatus.Idle;
  return {
    total: states.length,
    observed,
    unobserved: states.length - observed,
    available,
    byStatus,
    availabilityPct: observed === 0 ? null : (available / observed) * 100,
  };
}

// ── Summary ────────────────────────────────────────────────────────────────────

export interface KpiSummary {
  reference: ReferenceTime;
  production: ProductionTotals;
  activeOrders: number;
  runningOrders: number;
  delayedOrders: number;
  queuedOrders: number;
  completeOrders: number;
  overdueOrderIds: string[];
  machines: Availability;
  unacknowledgedAlerts: number;
}

export function computeKpis(dataset: Dataset, filters: GlobalFilters): KpiSummary {
  const orders = ordersInScope(dataset.workOrders, filters);
  const reference = contextReference(dataset, filters);
  const count = (status: WorkOrder["status"]) => orders.filter((order) => order.status === status).length;
  return {
    reference,
    production: productionTotals(orders),
    activeOrders: orders.filter(isActive).length,
    runningOrders: count("Running"),
    delayedOrders: count("Delayed"),
    queuedOrders: count("Queued"),
    completeOrders: count("Complete"),
    overdueOrderIds: orders.filter((order) => isOverdue(order, reference.epoch)).map((order) => order.id),
    machines: availability(machineStates(dataset, filters)),
    unacknowledgedAlerts: countUnacknowledgedAlerts(dataset.alerts, filters),
  };
}

// ── Trend and plant breakdown ──────────────────────────────────────────────────

export interface TrendPoint extends ProductionTotals {
  date: string;
  /** False when no orders exist for this date in the scope ("no data", not zero). */
  hasData: boolean;
}

/** Dataset dates up to and including the selected date, keeping the plant and shift scope. */
export function productionTrend(dataset: Dataset, filters: GlobalFilters): TrendPoint[] {
  const dates = [...new Set(dataset.workOrders.map((order) => order.productionDate))].filter((date) => date <= filters.date).sort();
  return dates.map((date) => {
    const totals = productionTotals(ordersInScope(dataset.workOrders, { ...filters, date }));
    return { date, hasData: totals.orderCount > 0, ...totals };
  });
}

export interface PlantSummary {
  plant: Plant;
  totals: ProductionTotals;
}

/** Per-plant totals for the selected date and shift; only the selected plant when one is chosen. */
export function plantSummaries(dataset: Dataset, filters: GlobalFilters): PlantSummary[] {
  return dataset.plants
    .filter((plant) => filters.plantId === null || plant.id === filters.plantId)
    .map((plant) => ({ plant, totals: productionTotals(ordersInScope(dataset.workOrders, { ...filters, plantId: plant.id })) }));
}
