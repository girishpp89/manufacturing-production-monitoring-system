// Demo clock. The app never uses the computer's clock for business rules: "now" is the
// reference time of the selected date/shift, taken from the machine snapshots.
import type { IsoDate, IsoTimestamp, MachineSnapshot, Shift } from "@/types/domain";

/** Epoch milliseconds for an offset-aware ISO timestamp (offsets are honoured). */
export function toEpoch(timestamp: IsoTimestamp): number {
  return Date.parse(timestamp);
}

/** "+05:30" from "2026-12-22T18:00:00+05:30" ("Z" → "+00:00"). */
export function offsetOf(timestamp: IsoTimestamp): string {
  const match = /([+-]\d{2}:\d{2}|Z)$/.exec(timestamp);
  return !match || match[1] === "Z" ? "+00:00" : match[1]!;
}

/** Formats epoch ms as an ISO timestamp in the given fixed offset, e.g. "2026-12-22T18:00:00+05:30". */
export function toOffsetIso(epoch: number, offset: string): IsoTimestamp {
  const [, sign, hh, mm] = /^([+-])(\d{2}):(\d{2})$/.exec(offset) ?? ["", "+", "00", "00"];
  const minutes = (sign === "-" ? -1 : 1) * (Number(hh) * 60 + Number(mm));
  const local = new Date(epoch + minutes * 60_000).toISOString().slice(0, 19);
  return `${local}${offset}`;
}

export interface ReferenceTime {
  at: IsoTimestamp;
  epoch: number;
  /** "snapshot": latest observation for the date/shift. "shift-end": no snapshot, end of shift used. */
  source: "snapshot" | "shift-end";
}

/**
 * Reference ("demo now") for a date and optional shift:
 *  - the latest machine snapshot observedAt on that date (in that shift if one is selected),
 *    across all plants, so every plant in a context is judged against the same moment;
 *  - if no snapshot exists, the end time of the shift (or of the last shift) on that date,
 *    in the dataset's time-zone offset.
 * 22 Dec: All shifts / Shift B → 18:00, Shift A → 14:00.
 */
export function referenceTime(
  snapshots: readonly MachineSnapshot[],
  shifts: readonly Shift[],
  date: IsoDate,
  shiftId: string | null,
  offset: string,
): ReferenceTime {
  let latest: MachineSnapshot | null = null;
  for (const snapshot of snapshots) {
    if (snapshot.date !== date || (shiftId !== null && snapshot.shiftId !== shiftId)) continue;
    if (!latest || toEpoch(snapshot.observedAt) > toEpoch(latest.observedAt)) latest = snapshot;
  }
  if (latest) return { at: latest.observedAt, epoch: toEpoch(latest.observedAt), source: "snapshot" };

  const candidates = shiftId === null ? shifts : shifts.filter((s) => s.id === shiftId);
  const end = candidates.map((s) => s.end).sort().at(-1) ?? "23:59";
  const at = `${date}T${end}:00${offset}`;
  return { at, epoch: toEpoch(at), source: "shift-end" };
}

/** Latest of the given times plus `stepMs` after the last one if requested (deterministic simulated time). */
export function simulatedTime(after: readonly number[], atLeast: number, offset: string, stepMs = 60_000): IsoTimestamp {
  const lastEvent = after.length > 0 ? Math.max(...after) + stepMs : -Infinity;
  return toOffsetIso(Math.max(atLeast, lastEvent), offset);
}
