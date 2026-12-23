// The read-only seed: data/Production_Monitoring_Mock_Data.json, validated once at load.
// The JSON file is never written; user edits are stored separately as overrides
// (src/lib/store) and applied on top of this seed.
import seedJson from "../../data/Production_Monitoring_Mock_Data.json";
import type { Dataset } from "@/types/domain";
import { validateDataset } from "./validate-dataset";

export class SeedValidationError extends Error {
  constructor(readonly issues: string[]) {
    super(`The demo dataset failed validation (${issues.length} issue${issues.length === 1 ? "" : "s"}): ${issues.slice(0, 5).join("; ")}`);
    this.name = "SeedValidationError";
  }
}

/** Validates raw JSON or throws with every issue found (surfaces in the route error boundary). */
export function loadSeed(raw: unknown): Dataset {
  const result = validateDataset(raw);
  if (!result.ok) throw new SeedValidationError(result.issues);
  return result.dataset;
}

export const seed: Dataset = loadSeed(seedJson);

export const seedPlants = seed.plants;
export const seedShifts = seed.shifts;
export const seedLines = seed.lines;

/** Production dates that have data, ascending (YYYY-MM-DD). The date filter offers only these. */
export const seedDates: readonly string[] = [...new Set(seed.workOrders.map((order) => order.productionDate))].sort();

export const seedDefaultDate: string = seed.metadata.defaultDate;
export const seedTimeZone: string = seed.metadata.timezone;

/** All work-order IDs present in the seed, in file order. */
export const seedWorkOrderIds: readonly string[] = seed.workOrders.map((order) => order.id);

export function isSeedWorkOrderId(id: string): boolean {
  return seedWorkOrderIds.includes(id);
}
