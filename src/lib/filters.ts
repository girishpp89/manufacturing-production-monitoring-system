// Global filter contract (Plant / Shift / Date), shared by every module.
// Stored in the URL so context survives navigation, reloads and back/forward.
// Defaults are omitted from the URL: All Plants / All Shifts / seed default date.
import { seedDates, seedDefaultDate, seedPlants, seedShifts } from "@/lib/seed";
import { formatCalendarDate } from "@/utils/format";

export interface GlobalFilters {
  /** Plant id, or null for All Plants. */
  plantId: string | null;
  /** Shift id, or null for All Shifts. */
  shiftId: string | null;
  /** Production date YYYY-MM-DD (always one of the seed dates). */
  date: string;
}

export const FILTER_PARAMS = { plant: "plant", shift: "shift", date: "date" } as const;
const GLOBAL_KEYS: readonly string[] = Object.values(FILTER_PARAMS);

export const DEFAULT_FILTERS: GlobalFilters = { plantId: null, shiftId: null, date: seedDefaultDate };

export interface ParsedFilters {
  filters: GlobalFilters;
  /** Params present in the URL but not valid for this dataset (ignored, reported to the user). */
  invalid: Array<{ param: string; value: string }>;
}

interface ReadableParams {
  get(name: string): string | null;
}

export function parseGlobalFilters(params: ReadableParams): ParsedFilters {
  const invalid: ParsedFilters["invalid"] = [];
  const read = (param: string, valid: (value: string) => boolean): string | null => {
    const value = params.get(param);
    if (value === null || value === "") return null;
    if (valid(value)) return value;
    invalid.push({ param, value });
    return null;
  };

  const plantId = read(FILTER_PARAMS.plant, (v) => seedPlants.some((p) => p.id === v));
  const shiftId = read(FILTER_PARAMS.shift, (v) => seedShifts.some((s) => s.id === v));
  const date = read(FILTER_PARAMS.date, (v) => seedDates.includes(v)) ?? DEFAULT_FILTERS.date;
  return { filters: { plantId, shiftId, date }, invalid };
}

export function isDefaultFilters(filters: GlobalFilters): boolean {
  return filters.plantId === null && filters.shiftId === null && filters.date === DEFAULT_FILTERS.date;
}

/** Number of global filters that differ from the default (for the mobile "Filters" button). */
export function activeFilterCount(filters: GlobalFilters): number {
  return Number(filters.plantId !== null) + Number(filters.shiftId !== null) + Number(filters.date !== DEFAULT_FILTERS.date);
}

/**
 * Returns new search params with the global filters applied. Non-global params
 * (e.g. a module's local search) are preserved; invalid global values are dropped.
 */
export function applyGlobalFilters(current: URLSearchParams, filters: GlobalFilters): URLSearchParams {
  const next = new URLSearchParams(current);
  for (const key of GLOBAL_KEYS) next.delete(key);
  if (filters.plantId) next.set(FILTER_PARAMS.plant, filters.plantId);
  if (filters.shiftId) next.set(FILTER_PARAMS.shift, filters.shiftId);
  if (filters.date !== DEFAULT_FILTERS.date) next.set(FILTER_PARAMS.date, filters.date);
  return next;
}

/**
 * Link to another module carrying only the global filters (not module-local params),
 * plus optional extra params for the destination (e.g. { machine: "M04" }).
 */
export function hrefWithGlobalFilters(pathname: string, filters: GlobalFilters, extra: Record<string, string> = {}): string {
  const params = applyGlobalFilters(new URLSearchParams(), filters);
  for (const [key, value] of Object.entries(extra)) params.set(key, value);
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function plantLabel(plantId: string | null): string {
  if (plantId === null) return "All Plants";
  return seedPlants.find((p) => p.id === plantId)?.name ?? plantId;
}

export function shiftLabel(shiftId: string | null, withHours = false): string {
  if (shiftId === null) return "All Shifts";
  const shift = seedShifts.find((s) => s.id === shiftId);
  if (!shift) return shiftId;
  return withHours ? `${shift.name} (${shift.start}–${shift.end})` : shift.name;
}

/** "All Plants · All Shifts · 22 December 2026" (long) or "… · 22 Dec" (short). */
export function describeFilters(filters: GlobalFilters, style: "long" | "medium" | "short" = "long"): string {
  return [plantLabel(filters.plantId), shiftLabel(filters.shiftId), formatCalendarDate(filters.date, style)].join(" · ");
}

export const plantOptions = [{ value: "", label: "All Plants" }, ...seedPlants.map((p) => ({ value: p.id, label: p.name }))];
export function shiftOptions(withHours = false) {
  return [{ value: "", label: "All Shifts" }, ...seedShifts.map((s) => ({ value: s.id, label: shiftLabel(s.id, withHours) }))];
}
export const dateOptions = [...seedDates].reverse().map((d) => ({ value: d, label: formatCalendarDate(d, "long") }));
