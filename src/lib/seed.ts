// Phase 1 minimal seed access: only what route generation needs.
// Phase 4 replaces this with the typed, validated seed loader (src/types + validation),
// keeping data/Production_Monitoring_Mock_Data.json unchanged as the single source.
import seedJson from "../../data/Production_Monitoring_Mock_Data.json";

interface SeedWorkOrderRef {
  id: string;
}

const workOrders: readonly SeedWorkOrderRef[] = seedJson.workOrders;

/** All work-order IDs present in the seed, in file order. */
export const seedWorkOrderIds: readonly string[] = workOrders.map((order) => order.id);

export function isSeedWorkOrderId(id: string): boolean {
  return seedWorkOrderIds.includes(id);
}
