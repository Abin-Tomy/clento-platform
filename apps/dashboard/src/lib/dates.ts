/*
 * Calendar days as ISO text (YYYY-MM-DD). Text arithmetic only: no clock and no time zone, so
 * the server and the browser always agree.
 */

const utc = (iso: string, days = 0) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d + days);
};

/** An ISO date moved by whole days. */
export function shiftDays(iso: string, days: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC' }).format(utc(iso, days));
}

/** The last day of a one year term starting on this date: 1 Jan 2027 gives 31 Dec 2027. */
export function endOfYearTerm(start: string): string {
  return shiftDays(`${Number(start.slice(0, 4)) + 1}${start.slice(4)}`, -1);
}

/** The Monday of the week a date is in. */
export function startOfWeek(iso: string): string {
  return shiftDays(iso, -((new Date(utc(iso)).getUTCDay() + 6) % 7));
}

/** Whole days from one ISO date to another. */
export const daysBetween = (from: string, to: string) =>
  Math.round((utc(to) - utc(from)) / 86_400_000);

/** A date a person can have typed: right shape and a real day. */
export function isIsoDate(text: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && shiftDays(text, 0) === text;
}
