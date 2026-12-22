import 'server-only';

/**
 * The mock data's "today". Fixed so renders are deterministic; replace with the request date
 * when the API exists.
 */
export const TODAY = '2026-12-04';

export { shiftDays } from '@/lib/dates';
