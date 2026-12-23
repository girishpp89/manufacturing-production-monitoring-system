// Local edits are stored as minimal overrides keyed by entity ID and applied on top of the
// immutable seed. Only status / delay reason / added activity (orders) and acknowledgement
// (alerts) can change; quantities, machines and everything else always come from the seed.
import type { ActivityEntry, Dataset } from "@/types/domain";
import { ORDER_STATUSES, type OrderStatus } from "@/types/status";

export const OVERRIDES_SCHEMA_VERSION = 1;

export interface WorkOrderOverride {
  status: OrderStatus;
  delayReason: string | null;
  /** Entries appended after the seed's activityHistory, oldest first. */
  addedActivity: ActivityEntry[];
}

export interface AlertOverride {
  acknowledgedAt: string;
  acknowledgedBy: string;
}

export interface Overrides {
  workOrders: Readonly<Record<string, WorkOrderOverride>>;
  alerts: Readonly<Record<string, AlertOverride>>;
}

export const EMPTY_OVERRIDES: Overrides = Object.freeze({ workOrders: Object.freeze({}), alerts: Object.freeze({}) });

export function hasOverrides(overrides: Overrides): boolean {
  return Object.keys(overrides.workOrders).length > 0 || Object.keys(overrides.alerts).length > 0;
}

/** Seed + overrides → the dataset every screen reads. Returns the seed itself when nothing changed. */
export function applyOverrides(seed: Dataset, overrides: Overrides): Dataset {
  if (!hasOverrides(overrides)) return seed;
  return {
    ...seed,
    workOrders: seed.workOrders.map((order) => {
      const o = overrides.workOrders[order.id];
      return o ? { ...order, status: o.status, delayReason: o.delayReason, activityHistory: [...order.activityHistory, ...o.addedActivity] } : order;
    }),
    alerts: seed.alerts.map((alert) => {
      const o = overrides.alerts[alert.id];
      return o && !alert.acknowledged ? { ...alert, acknowledged: true, acknowledgedAt: o.acknowledgedAt, acknowledgedBy: o.acknowledgedBy } : alert;
    }),
  };
}

// ── Stored form ────────────────────────────────────────────────────────────────

interface StoredOverrides {
  schemaVersion: number;
  /** metadata.version of the seed the edits were made against. */
  seedVersion: string;
  workOrders: Record<string, WorkOrderOverride>;
  alerts: Record<string, AlertOverride>;
}

export function serializeOverrides(overrides: Overrides, seedVersion: string): string {
  const stored: StoredOverrides = {
    schemaVersion: OVERRIDES_SCHEMA_VERSION,
    seedVersion,
    workOrders: { ...overrides.workOrders },
    alerts: { ...overrides.alerts },
  };
  return JSON.stringify(stored);
}

export type ParseIssue = "malformed" | "version-mismatch" | "dropped-entries";
export interface ParsedOverrides {
  overrides: Overrides;
  /** Set when stored data could not be used in full; the UI explains what happened. */
  issue: ParseIssue | null;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
const isTimestamp = (value: unknown): value is string => isText(value) && !Number.isNaN(Date.parse(value));

function isActivityEntry(value: unknown): value is ActivityEntry {
  if (!isObject(value) || !isTimestamp(value.timestamp) || !isText(value.action) || !isText(value.actor)) return false;
  for (const key of ["reason", "previousReason"] as const) if (value[key] !== undefined && !isText(value[key])) return false;
  for (const key of ["fromStatus", "toStatus"] as const) {
    if (value[key] !== undefined && !ORDER_STATUSES.includes(value[key] as OrderStatus)) return false;
  }
  return true;
}

/**
 * Parses stored overrides defensively. Unknown IDs and entries that break the business
 * rules (e.g. Complete below target, Delayed without a reason) are dropped individually;
 * unreadable JSON or another schema/seed version discards everything.
 */
export function parseStoredOverrides(text: string | null, seed: Dataset): ParsedOverrides {
  if (text === null) return { overrides: EMPTY_OVERRIDES, issue: null };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { overrides: EMPTY_OVERRIDES, issue: "malformed" };
  }
  if (!isObject(raw) || !isObject(raw.workOrders) || !isObject(raw.alerts)) return { overrides: EMPTY_OVERRIDES, issue: "malformed" };
  if (raw.schemaVersion !== OVERRIDES_SCHEMA_VERSION || raw.seedVersion !== seed.metadata.version) {
    return { overrides: EMPTY_OVERRIDES, issue: "version-mismatch" };
  }

  let dropped = false;
  const workOrders: Record<string, WorkOrderOverride> = {};
  const ordersById = new Map(seed.workOrders.map((order) => [order.id, order]));
  for (const [id, value] of Object.entries(raw.workOrders)) {
    const order = ordersById.get(id);
    const valid =
      order &&
      isObject(value) &&
      ORDER_STATUSES.includes(value.status as OrderStatus) &&
      (value.delayReason === null || isText(value.delayReason)) &&
      (value.status === "Delayed") === isText(value.delayReason) &&
      (value.status !== "Complete" || order.completedUnits >= order.targetUnits) &&
      Array.isArray(value.addedActivity) &&
      value.addedActivity.every(isActivityEntry);
    if (valid) {
      workOrders[id] = {
        status: value.status as OrderStatus,
        delayReason: value.delayReason as string | null,
        addedActivity: value.addedActivity as ActivityEntry[],
      };
    } else dropped = true;
  }

  const alerts: Record<string, AlertOverride> = {};
  const alertIds = new Set(seed.alerts.map((alert) => alert.id));
  for (const [id, value] of Object.entries(raw.alerts)) {
    if (alertIds.has(id) && isObject(value) && isTimestamp(value.acknowledgedAt) && isText(value.acknowledgedBy)) {
      alerts[id] = { acknowledgedAt: value.acknowledgedAt, acknowledgedBy: value.acknowledgedBy };
    } else dropped = true;
  }

  return { overrides: { workOrders, alerts }, issue: dropped ? "dropped-entries" : null };
}
