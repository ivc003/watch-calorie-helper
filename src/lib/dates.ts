// Calendar dates as ISO strings (YYYY-MM-DD), computed in UTC so time zones never shift a day.

const DAY_MS = 86_400_000;

export const isoToMs = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);
export const msToIso = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export const addDays = (iso: string, days: number): string =>
  msToIso(isoToMs(iso) + Math.round(days) * DAY_MS);

export const daysBetween = (from: string, to: string): number =>
  Math.round((isoToMs(to) - isoToMs(from)) / DAY_MS);

/** Today in the user's local time zone. */
export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Jan 12" (adds the year when it differs from `refYear`). */
export function formatShortDate(iso: string, refYear?: number): string {
  const d = new Date(isoToMs(iso));
  const base = `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
  return refYear !== undefined && d.getUTCFullYear() !== refYear
    ? `${base}, ${d.getUTCFullYear()}`
    : base;
}

export const weekdayShort = (iso: string): string => WEEKDAYS[new Date(isoToMs(iso)).getUTCDay()];
