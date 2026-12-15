/**
 * Time helpers.
 *
 * Instants are stored in UTC and shown in Indian Standard Time. India has used UTC+05:30 all
 * year since 1945, with no daylight saving, so a fixed offset is exact. These helpers use that
 * offset rather than Intl time zone data, so they behave the same in Node, browsers and React
 * Native.
 *
 * None of them reads the clock. Pass the current instant in (`istDateOf(now)`), which keeps
 * renders and tests deterministic.
 */

export const IST_TIME_ZONE = 'Asia/Kolkata';

/** IST is UTC plus 5 hours 30 minutes. */
export const IST_OFFSET_MINUTES = 330;

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;
const IST_OFFSET_MS = IST_OFFSET_MINUTES * MS_PER_MINUTE;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A calendar date, `YYYY-MM-DD`, read as midnight UTC in milliseconds; throws if invalid. */
function parseIsoDate(day: string): number {
  const match = ISO_DATE.exec(day);
  if (match) {
    const [, y = '', m = '', d = ''] = match;
    const ms = Date.UTC(Number(y), Number(m) - 1, Number(d));
    // Date.UTC rolls 2026-02-30 over to March; a real date survives the round trip.
    if (new Date(ms).toISOString().slice(0, 10) === day) return ms;
  }
  throw new RangeError(`Not a calendar date (YYYY-MM-DD): ${day}`);
}

function assertValidInstant(instant: Date): number {
  const ms = instant.getTime();
  if (Number.isNaN(ms)) throw new RangeError('Invalid date');
  return ms;
}

/** True for a real calendar date written `YYYY-MM-DD`. */
export function isIsoDate(day: string): boolean {
  try {
    parseIsoDate(day);
    return true;
  } catch {
    return false;
  }
}

/**
 * The IST calendar date of an instant. `2026-12-14T20:00:00Z` is already 15 December in India,
 * so it gives `"2026-12-15"`.
 */
export function istDateOf(instant: Date): string {
  return new Date(assertValidInstant(instant) + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * The start (inclusive) and end (exclusive) of an IST calendar day, as UTC instants, for
 * queries such as "today's bookings": `start <= t < end`.
 */
export function istDayRange(day: string): { start: Date; end: Date } {
  const start = parseIsoDate(day) - IST_OFFSET_MS;
  return { start: new Date(start), end: new Date(start + MS_PER_DAY) };
}

/** An IST calendar date moved by whole days (`shiftIstDate("2026-12-31", 1)` is 2027-01-01). */
export function shiftIstDate(day: string, days: number): string {
  if (!Number.isSafeInteger(days)) throw new RangeError(`Not a whole number of days: ${days}`);
  return new Date(parseIsoDate(day) + days * MS_PER_DAY).toISOString().slice(0, 10);
}
