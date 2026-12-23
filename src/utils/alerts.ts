// Alert scoping rules (CLAUDE.md §7): alerts belong to their origin date, shift and plant.
// The global count is "unacknowledged alerts in scope" — not unresolved faults.
import type { GlobalFilters } from "@/lib/filters";

export interface ScopedAlert {
  date: string;
  shiftId: string;
  plantId: string;
  acknowledged: boolean;
}

export function isAlertInScope(alert: ScopedAlert, filters: GlobalFilters): boolean {
  return (
    alert.date === filters.date &&
    (filters.plantId === null || alert.plantId === filters.plantId) &&
    (filters.shiftId === null || alert.shiftId === filters.shiftId)
  );
}

export function countUnacknowledgedAlerts(alerts: readonly ScopedAlert[], filters: GlobalFilters): number {
  return alerts.filter((alert) => !alert.acknowledged && isAlertInScope(alert, filters)).length;
}
