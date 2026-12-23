// Work-order list and detail helpers: local list filters (kept in the URL so Back restores
// them), the summary groups, and the records linked to an order. Pure functions.
import type { Alert, Dataset, Line, MachineSnapshot, WorkOrder } from "@/types/domain";
import { ORDER_STATUSES, PRIORITIES, type OrderStatus, type Priority } from "@/types/status";
import { isOverdue } from "./kpi";
import { WORK_ORDER_SORT_KEYS, type SortDirection, type WorkOrderSortKey } from "./sorting";
import { toEpoch } from "./time";

/** Rows per page. 6 so the 8 orders of the default day actually exercise pagination (decision F2). */
export const WORK_ORDER_PAGE_SIZE = 6;

/** Query parameters of the work-order list (local to /work-orders; global filters are separate). */
export const WORK_ORDER_LIST_PARAMS = {
  query: "q",
  status: "status",
  priority: "priority",
  line: "line",
  /** "exceptions" = overdue or Delayed (the dashboard's Overdue link). */
  view: "view",
  sort: "sort",
  direction: "dir",
  page: "page",
} as const;

export interface WorkOrderListFilters {
  query: string;
  status: OrderStatus | null;
  priority: Priority | null;
  lineId: string | null;
  exceptionsOnly: boolean;
  /** null = default urgency order. */
  sort: Exclude<WorkOrderSortKey, "urgency"> | null;
  direction: SortDirection;
  page: number;
}

export const DEFAULT_WORK_ORDER_LIST: WorkOrderListFilters = {
  query: "",
  status: null,
  priority: null,
  lineId: null,
  exceptionsOnly: false,
  sort: null,
  direction: "ascending",
  page: 1,
};

interface ReadableParams {
  get(name: string): string | null;
}

function oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | null {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

/** Reads the list state from the URL. Unknown values are ignored rather than emptying the list. */
export function parseWorkOrderListFilters(params: ReadableParams, linesInScope: readonly Line[]): WorkOrderListFilters {
  const P = WORK_ORDER_LIST_PARAMS;
  const line = params.get(P.line);
  const sort = oneOf(params.get(P.sort), WORK_ORDER_SORT_KEYS);
  const page = Number.parseInt(params.get(P.page) ?? "", 10);
  return {
    query: params.get(P.query) ?? "",
    status: oneOf(params.get(P.status), ORDER_STATUSES),
    priority: oneOf(params.get(P.priority), PRIORITIES),
    lineId: line && linesInScope.some((l) => l.id === line) ? line : null,
    exceptionsOnly: params.get(P.view) === "exceptions",
    sort: sort === "urgency" ? null : sort,
    direction: params.get(P.direction) === "descending" ? "descending" : "ascending",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

/** The URL values for a list state (null = remove the parameter). */
export function workOrderListParamValues(filters: WorkOrderListFilters): Record<string, string | null> {
  const P = WORK_ORDER_LIST_PARAMS;
  return {
    [P.query]: filters.query || null,
    [P.status]: filters.status,
    [P.priority]: filters.priority,
    [P.line]: filters.lineId,
    [P.view]: filters.exceptionsOnly ? "exceptions" : null,
    [P.sort]: filters.sort,
    [P.direction]: filters.sort && filters.direction === "descending" ? "descending" : null,
    [P.page]: filters.page > 1 ? String(filters.page) : null,
  };
}

/** True when search or a filter narrows the list (sorting and paging do not count). */
export function hasWorkOrderListFilters(filters: WorkOrderListFilters): boolean {
  return (
    filters.query.trim() !== "" || filters.status !== null || filters.priority !== null || filters.lineId !== null || filters.exceptionsOnly
  );
}

/** An exception is an overdue order or a Delayed one (a unique union: an order counts once). */
export function isException(order: WorkOrder, referenceEpoch: number): boolean {
  return order.status === "Delayed" || isOverdue(order, referenceEpoch);
}

/** Case-insensitive search on ID or product; status, priority, line and exceptions exact. */
export function filterWorkOrders(orders: readonly WorkOrder[], filters: WorkOrderListFilters, referenceEpoch: number): WorkOrder[] {
  const needle = filters.query.trim().toLowerCase();
  return orders.filter((order) => {
    if (needle && !order.id.toLowerCase().includes(needle) && !order.product.toLowerCase().includes(needle)) return false;
    if (filters.status !== null && order.status !== filters.status) return false;
    if (filters.priority !== null && order.priority !== filters.priority) return false;
    if (filters.lineId !== null && order.lineId !== filters.lineId) return false;
    if (filters.exceptionsOnly && !isException(order, referenceEpoch)) return false;
    return true;
  });
}

export interface WorkOrderSummary {
  /** Overdue ∪ Delayed, each order once. */
  exceptions: WorkOrder[];
  /** How the exceptions split by status (an overdue order may be Running). */
  exceptionStatusCounts: Partial<Record<OrderStatus, number>>;
  byStatus: Record<OrderStatus, WorkOrder[]>;
}

export function summarizeWorkOrders(orders: readonly WorkOrder[], referenceEpoch: number): WorkOrderSummary {
  const byStatus: Record<OrderStatus, WorkOrder[]> = { Queued: [], Running: [], Delayed: [], Complete: [] };
  const exceptions: WorkOrder[] = [];
  const exceptionStatusCounts: Partial<Record<OrderStatus, number>> = {};
  for (const order of orders) {
    byStatus[order.status].push(order);
    if (isException(order, referenceEpoch)) {
      exceptions.push(order);
      exceptionStatusCounts[order.status] = (exceptionStatusCounts[order.status] ?? 0) + 1;
    }
  }
  return { exceptions, exceptionStatusCounts, byStatus };
}

/** Snapshots on the order's date that name it as their related order (latest per machine). */
export function machinesForOrder(dataset: Dataset, order: WorkOrder): MachineSnapshot[] {
  const latest = new Map<string, MachineSnapshot>();
  for (const snapshot of dataset.machineSnapshots) {
    if (snapshot.date !== order.productionDate || snapshot.relatedWorkOrderId !== order.id) continue;
    const current = latest.get(snapshot.machineId);
    if (!current || toEpoch(snapshot.observedAt) > toEpoch(current.observedAt)) latest.set(snapshot.machineId, snapshot);
  }
  return [...latest.values()].sort((a, b) => a.machineId.localeCompare(b.machineId, "en", { numeric: true }));
}

/** Alerts that reference the order directly or through a machine. */
export function alertsForOrder(alerts: readonly Alert[], orderId: string): Alert[] {
  return alerts.filter((a) => a.relatedWorkOrderId === orderId || (a.referenceType === "workOrder" && a.referenceId === orderId));
}

/** Activity newest first (ties keep recorded order reversed, so the latest entry leads). */
export function activityNewestFirst(order: WorkOrder): WorkOrder["activityHistory"] {
  return order.activityHistory
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => toEpoch(b.entry.timestamp) - toEpoch(a.entry.timestamp) || b.index - a.index)
    .map(({ entry }) => entry);
}
