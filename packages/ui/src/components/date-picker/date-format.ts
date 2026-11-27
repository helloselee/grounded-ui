import type { DateRange } from "react-day-picker";

/**
 * Dates here are calendar dates, not instants: local midnight, no time. Everything is read
 * from local parts; `toISOString()` is never used, because it shifts the day for anyone east of UTC.
 */

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

/** ICU puts thin spaces around the range dash; Grounded UI shows plain spaces ("Nov 1 – 8, 2026"). */
const plainSpaces = (s: string) => s.replace(/[\u2009\u202f]/g, " ");

/** "Nov 1, 2026". */
export function formatDate(date: Date): string {
  return plainSpaces(DATE.format(date));
}

/**
 * `Intl.DateTimeFormat#formatRange`: "Nov 1 – 8, 2026", "Nov 28 – Dec 3, 2026", "Dec 28, 2026 – Jan 3, 2027"; a
 * one-day range is "Nov 1, 2026".
 */
export function formatDateRange(range: { from: Date; to: Date }): string {
  return plainSpaces(DATE.formatRange(range.from, range.to));
}

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

/** `YYYY-MM-DD` from the local date parts. */
export function toDateValue(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** One form value for a range, an ISO 8601 interval: `2026-11-09/2026-11-13`. */
export function toRangeValue(range: { from: Date; to: Date }): string {
  return `${toDateValue(range.from)}/${toDateValue(range.to)}`;
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function isSameRange(a: DateRange | undefined, b: DateRange | undefined): boolean {
  const same = (x?: Date, y?: Date) => (x && y ? isSameDay(x, y) : x === y);
  return same(a?.from, b?.from) && same(a?.to, b?.to);
}
