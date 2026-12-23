// Deterministic orderings shared by every list (never plain lexical sorting of labels).
import type { WorkOrder } from "@/types/domain";
import { MACHINE_STATUSES, ORDER_STATUSES, PRIORITIES, type MachineStatus } from "@/types/status";
import { isOverdue, orderProgressPct, type MachineState } from "./kpi";
import { toEpoch } from "./time";

const priorityRank = (order: WorkOrder) => PRIORITIES.indexOf(order.priority); // Urgent 0 … Normal 2

/** 0: overdue or Delayed (exceptions) · 1: Running / Queued · 2: Complete. */
function urgencyGroup(order: WorkOrder, referenceEpoch: number): number {
  if (order.status === "Complete") return 2;
  return isOverdue(order, referenceEpoch) || order.status === "Delayed" ? 0 : 1;
}

/**
 * Urgency-first order (dashboard recent orders, default list order): exceptions, then
 * priority (Urgent > High > Normal), then earliest due, then id.
 * Default 22 Dec: WO-102, WO-106, WO-101, WO-103, then Complete orders.
 */
export function compareByUrgency(referenceEpoch: number) {
  return (a: WorkOrder, b: WorkOrder): number =>
    urgencyGroup(a, referenceEpoch) - urgencyGroup(b, referenceEpoch) ||
    priorityRank(a) - priorityRank(b) ||
    toEpoch(a.dueAt) - toEpoch(b.dueAt) ||
    a.id.localeCompare(b.id);
}

export const WORK_ORDER_SORT_KEYS = ["urgency", "id", "product", "priority", "status", "dueAt", "progress"] as const;
export type WorkOrderSortKey = (typeof WORK_ORDER_SORT_KEYS)[number];
export type SortDirection = "ascending" | "descending";

/**
 * Column sorts. "Ascending" priority means most urgent first (Urgent > High > Normal);
 * status follows the workflow order Queued → Running → Delayed → Complete; dates and
 * progress compare numerically. Ties always fall back to urgency, then id.
 */
export function sortWorkOrders(
  orders: readonly WorkOrder[],
  key: WorkOrderSortKey,
  direction: SortDirection,
  referenceEpoch: number,
): WorkOrder[] {
  const urgency = compareByUrgency(referenceEpoch);
  const primary: Record<WorkOrderSortKey, (a: WorkOrder, b: WorkOrder) => number> = {
    urgency,
    id: (a, b) => a.id.localeCompare(b.id, "en", { numeric: true }),
    product: (a, b) => a.product.localeCompare(b.product, "en", { sensitivity: "base" }),
    priority: (a, b) => priorityRank(a) - priorityRank(b),
    status: (a, b) => ORDER_STATUSES.indexOf(a.status) - ORDER_STATUSES.indexOf(b.status),
    dueAt: (a, b) => toEpoch(a.dueAt) - toEpoch(b.dueAt),
    progress: (a, b) => (orderProgressPct(a) ?? -1) - (orderProgressPct(b) ?? -1),
  };
  const sign = direction === "ascending" ? 1 : -1;
  return [...orders].sort((a, b) => sign * primary[key](a, b) || urgency(a, b));
}

/** Exception-first machine order: Fault, Maintenance, Idle, Running, then unobserved; ties by id. */
export function compareMachineStates(a: MachineState, b: MachineState): number {
  const rank = (status: MachineStatus | undefined) => (status ? MACHINE_STATUSES.indexOf(status) : MACHINE_STATUSES.length);
  return rank(a.snapshot?.status) - rank(b.snapshot?.status) || a.machine.id.localeCompare(b.machine.id, "en", { numeric: true });
}
