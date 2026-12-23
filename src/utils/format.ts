// Shared display formatting. Phase 4 adds numbers, percentages and IST timestamps here.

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
