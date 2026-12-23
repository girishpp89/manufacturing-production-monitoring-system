// Alert scoping and ordering (CLAUDE.md §7, §9.5). Alerts belong to their origin date,
// shift and plant. The global count is "unacknowledged alerts in scope", not unresolved
// faults: acknowledging records review only and never changes machines or orders.
import type { GlobalFilters } from "@/lib/filters";
import type { Alert } from "@/types/domain";
import { SEVERITIES } from "@/types/status";

export type ScopedAlert = Pick<Alert, "date" | "shiftId" | "plantId" | "acknowledged">;

export function isAlertInScope(alert: ScopedAlert, filters: GlobalFilters): boolean {
  return (
    alert.date === filters.date &&
    (filters.plantId === null || alert.plantId === filters.plantId) &&
    (filters.shiftId === null || alert.shiftId === filters.shiftId)
  );
}

export function alertsInScope<T extends ScopedAlert>(alerts: readonly T[], filters: GlobalFilters): T[] {
  return alerts.filter((alert) => isAlertInScope(alert, filters));
}

export function countUnacknowledgedAlerts(alerts: readonly ScopedAlert[], filters: GlobalFilters): number {
  return alerts.filter((alert) => !alert.acknowledged && isAlertInScope(alert, filters)).length;
}

/**
 * Unacknowledged first, then severity (Critical > High > Info), then oldest first
 * (the exception waiting longest), then id. Matches the approved Priority Alerts order
 * AL-001, AL-002, AL-004.
 */
export function compareAlerts(a: Alert, b: Alert): number {
  return (
    Number(a.acknowledged) - Number(b.acknowledged) ||
    SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) ||
    Date.parse(a.timestamp) - Date.parse(b.timestamp) ||
    a.id.localeCompare(b.id)
  );
}

export function sortAlerts(alerts: readonly Alert[]): Alert[] {
  return [...alerts].sort(compareAlerts);
}
