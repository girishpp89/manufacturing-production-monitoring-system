// Shared display formatting. Values are aggregated raw and rounded only here.
//  - Percentages: half-up to 2 decimals, trailing zeros trimmed (77.5%, 76%, 66.67%); null → "N/A".
//  - Timestamps: shown in the plant time zone (Asia/Kolkata) whatever the viewer's zone,
//    12-hour clock ("11:45 AM"), dates "22 Dec 2026".

export const PLANT_TIME_ZONE = "Asia/Kolkata";

const dateFormatters = {
  long: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
  medium: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }),
  short: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
} as const;

/**
 * Formats a calendar date (YYYY-MM-DD, a production date, not an instant).
 * Parsed and formatted in UTC so the calendar day never shifts with the viewer's time zone.
 *   long "22 December 2026" · medium "22 Dec 2026" · short "22 Dec"
 */
export function formatCalendarDate(isoDate: string, style: keyof typeof dateFormatters = "long"): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const [, year, month, day] = match;
  return dateFormatters[style].format(new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))));
}

const timeFormatter = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: PLANT_TIME_ZONE });
const zonedDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: PLANT_TIME_ZONE });
const zonedDayYear = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: PLANT_TIME_ZONE });

/** "11:45 AM" in plant time. */
export function formatTime(timestamp: string): string {
  const epoch = Date.parse(timestamp);
  return Number.isNaN(epoch) ? timestamp : timeFormatter.format(epoch);
}

/** "22 Dec, 12:30 PM" (or "22 Dec 2026, 12:30 PM" with year) in plant time. */
export function formatDateTime(timestamp: string, withYear = false): string {
  const epoch = Date.parse(timestamp);
  if (Number.isNaN(epoch)) return timestamp;
  return `${(withYear ? zonedDayYear : zonedDay).format(epoch)}, ${timeFormatter.format(epoch)}`;
}

/** Half-up rounding for display (avoids 1.005 → 1.00 binary artefacts). */
export function roundHalfUp(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.sign(value) * (Math.round((Math.abs(value) + Number.EPSILON) * factor) / factor);
}

const numberFormatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function formatNumber(value: number): string {
  return numberFormatter.format(roundHalfUp(value));
}

/** "77.5%", "76%", "66.67%"; null (no denominator) → "N/A". */
export function formatPercent(value: number | null, digits = 2): string {
  if (value === null || !Number.isFinite(value)) return "N/A";
  return `${new Intl.NumberFormat("en-IN", { maximumFractionDigits: digits }).format(roundHalfUp(value, digits))}%`;
}

/** "180 units" / "1 unit". */
export function formatUnits(value: number): string {
  return `${formatNumber(value)} ${Math.abs(value) === 1 ? "unit" : "units"}`;
}
