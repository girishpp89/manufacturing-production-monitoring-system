// Machine list helpers: local search/line/status filters (kept in the URL so Back restores
// them) and the alerts that reference a machine. Pure functions, shared by the Machines page
// and the inspection drawer.
import type { Alert, Line } from "@/types/domain";
import { MACHINE_STATUSES, type MachineStatus } from "@/types/status";
import { sortAlerts } from "./alerts";
import { compareMachineStates } from "./sorting";
import type { MachineState } from "./kpi";

/** Query parameters of the machine list (local to /machines; global filters are separate). */
export const MACHINE_LIST_PARAMS = { query: "q", line: "line", status: "status" } as const;

/** Status filter value: a recorded status, or "no-data" for machines without a snapshot. */
export type MachineStatusFilter = MachineStatus | "no-data";

export interface MachineListFilters {
  query: string;
  lineId: string | null;
  status: MachineStatusFilter | null;
}

export const EMPTY_MACHINE_LIST_FILTERS: MachineListFilters = { query: "", lineId: null, status: null };

interface ReadableParams {
  get(name: string): string | null;
}

/**
 * Reads the local list filters. A line outside the current plant scope, or an unknown
 * status, is ignored (treated as "all") rather than producing an unexplained empty list.
 */
export function parseMachineListFilters(params: ReadableParams, linesInScope: readonly Line[]): MachineListFilters {
  const line = params.get(MACHINE_LIST_PARAMS.line);
  const status = params.get(MACHINE_LIST_PARAMS.status);
  return {
    query: params.get(MACHINE_LIST_PARAMS.query) ?? "",
    lineId: line && linesInScope.some((l) => l.id === line) ? line : null,
    status: status === "no-data" || (MACHINE_STATUSES as readonly string[]).includes(status ?? "") ? (status as MachineStatusFilter) : null,
  };
}

export function hasMachineListFilters(filters: MachineListFilters): boolean {
  return filters.query.trim() !== "" || filters.lineId !== null || filters.status !== null;
}

/** Case-insensitive match on machine ID or name; line and status exact. Exception-first order. */
export function filterMachineStates(states: readonly MachineState[], filters: MachineListFilters): MachineState[] {
  const needle = filters.query.trim().toLowerCase();
  return states
    .filter(({ machine, snapshot }) => {
      if (needle && !machine.id.toLowerCase().includes(needle) && !machine.name.toLowerCase().includes(needle)) return false;
      if (filters.lineId !== null && machine.lineId !== filters.lineId) return false;
      if (filters.status === "no-data") return snapshot === null;
      if (filters.status !== null && snapshot?.status !== filters.status) return false;
      return true;
    })
    .sort(compareMachineStates);
}

/** Alerts raised against a machine on a date (any shift), most urgent first. */
export function alertsForMachine(alerts: readonly Alert[], machineId: string, date: string): Alert[] {
  return sortAlerts(alerts.filter((a) => a.date === date && a.referenceType === "machine" && a.referenceId === machineId));
}
