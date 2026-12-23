// Alert scoping and ordering (CLAUDE.md §7, §9.5). Alerts belong to their origin date,
// shift and plant. The global count is "unacknowledged alerts in scope", not unresolved
// faults: acknowledging records review only and never changes machines or orders.
import type { GlobalFilters } from "@/lib/filters";
import type { Alert } from "@/types/domain";
import { SEVERITIES, type Severity } from "@/types/status";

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

// ── Alert list (local filters, kept in the URL) ───────────────────────────────

export const ALERT_LIST_PARAMS = { severity: "severity", status: "status" } as const;
export type AcknowledgementFilter = "unacknowledged" | "acknowledged";

export interface AlertListFilters {
  severity: Severity | null;
  status: AcknowledgementFilter | null;
}

export const EMPTY_ALERT_LIST_FILTERS: AlertListFilters = { severity: null, status: null };

/** Unknown values are ignored (treated as "all") rather than emptying the list. */
export function parseAlertListFilters(params: { get(name: string): string | null }): AlertListFilters {
  const severity = params.get(ALERT_LIST_PARAMS.severity);
  const status = params.get(ALERT_LIST_PARAMS.status);
  return {
    severity: (SEVERITIES as readonly string[]).includes(severity ?? "") ? (severity as Severity) : null,
    status: status === "unacknowledged" || status === "acknowledged" ? status : null,
  };
}

export function filterAlerts(alerts: readonly Alert[], filters: AlertListFilters): Alert[] {
  return alerts.filter(
    (alert) =>
      (filters.severity === null || alert.severity === filters.severity) &&
      (filters.status === null || (filters.status === "acknowledged") === alert.acknowledged),
  );
}

/** Unacknowledged alerts per severity, e.g. { Critical: 1, High: 2, Info: 0 }. */
export function unacknowledgedBySeverity(alerts: readonly Alert[]): Record<Severity, number> {
  const counts: Record<Severity, number> = { Critical: 0, High: 0, Info: 0 };
  for (const alert of alerts) if (!alert.acknowledged) counts[alert.severity] += 1;
  return counts;
}
