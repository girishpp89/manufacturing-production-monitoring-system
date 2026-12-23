// Minimal typed access to the read-only seed (data/Production_Monitoring_Mock_Data.json).
// Phase 4 replaces this with the validated seed loader and full entity types;
// the exported names here are kept so callers do not change.
import seedJson from "../../data/Production_Monitoring_Mock_Data.json";
import type { Severity } from "@/types/status";

export interface SeedPlant {
  id: string;
  name: string;
}

export interface SeedShift {
  id: string;
  name: string;
  start: string;
  end: string;
}

/** Alert fields needed for scoping and counting (full Alert type arrives in Phase 4). */
export interface SeedAlertScope {
  id: string;
  date: string;
  shiftId: string;
  plantId: string;
  severity: Severity;
  acknowledged: boolean;
}

export const seedPlants: readonly SeedPlant[] = seedJson.plants;
export const seedShifts: readonly SeedShift[] = seedJson.shifts;
export const seedAlerts: readonly SeedAlertScope[] = seedJson.alerts.map((alert) => ({
  id: alert.id,
  date: alert.date,
  shiftId: alert.shiftId,
  plantId: alert.plantId,
  severity: alert.severity as Severity,
  acknowledged: alert.acknowledged,
}));

/** Production dates that have data, ascending (YYYY-MM-DD). The date filter offers only these. */
export const seedDates: readonly string[] = [...new Set(seedJson.workOrders.map((order) => order.productionDate))].sort();

export const seedDefaultDate: string = seedJson.metadata.defaultDate;
export const seedTimeZone: string = seedJson.metadata.timezone;

/** All work-order IDs present in the seed, in file order. */
export const seedWorkOrderIds: readonly string[] = seedJson.workOrders.map((order) => order.id);

export function isSeedWorkOrderId(id: string): boolean {
  return seedWorkOrderIds.includes(id);
}
