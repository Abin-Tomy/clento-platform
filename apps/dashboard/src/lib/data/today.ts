import 'server-only';

/**
 * The mock data's "today". Fixed so renders are deterministic; replace with the request date
 * when the API exists.
 */
export const TODAY = '2026-12-04';

/** An ISO date moved by whole days, as text arithmetic (no clock, no time zone). */
export function shiftDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC' }).format(Date.UTC(y, m - 1, d + days));
}
