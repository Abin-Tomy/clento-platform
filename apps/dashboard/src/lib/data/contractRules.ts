/*
 * Contract rules shared by the server data layer and the browser (the Contracts page filters its
 * rows here, so contracts created in this session show with the stored ones). Pure functions
 * over plain records: no mock imports and no 'server-only'.
 *
 * Status follows from the dates against today:
 *   draft    starts after today
 *   expired  ended before today
 *   renewing ends within 30 days after today and is not renewed
 *   active   everything else that has started (including renewed contracts ending soon)
 * Scope and monthly value follow from the sites covered: their services and crew sizes, at a
 * monthly rate per person per service.
 */
import { daysBetween, shiftDays } from '@/lib/dates';
import type { ServiceId } from '@/types/booking';
import type { ContractRow, ContractStatus, ContractSummary } from '@/types/contract';
import { BOOKING_SERVICE_LABELS } from './bookingRules';

export const CONTRACT_STATUSES: readonly ContractStatus[] = [
  'active',
  'renewing',
  'draft',
  'expired',
];
export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  active: 'Active',
  renewing: 'Renewing',
  draft: 'Draft',
  expired: 'Expired',
};
/** Tab labels differ from the chip for Renewing. */
export const CONTRACT_TAB_LABELS: Record<ContractStatus, string> = {
  ...CONTRACT_STATUS_LABELS,
  renewing: 'Renewing soon',
};

/** Rupees per person per month, by service. */
export const MONTHLY_RATE: Record<ServiceId, number> = {
  'daily-housekeeping': 26000,
  'washroom-care': 18000,
  'deep-cleaning': 22000,
};
const RENEWAL_WINDOW_DAYS = 30;

export function contractStatus(
  c: { start: string; end: string; renewed?: boolean },
  today: string,
): ContractStatus {
  if (c.start > today) return 'draft';
  if (c.end < today) return 'expired';
  if (c.end <= shiftDays(today, RENEWAL_WINDOW_DAYS) && !c.renewed) return 'renewing';
  return 'active';
}

/** A customer has a contract in force while one of theirs is Active or Renewing. */
export const isInForce = (status: ContractStatus) => status === 'active' || status === 'renewing';

/** A site as a contract sees it. */
export interface ContractSite {
  service: ServiceId;
  /** Crew size. */
  staff: number;
}

/** Rupees per month for one site, to the nearest thousand. */
export const siteMonthly = (s: ContractSite) =>
  Math.round((s.staff * MONTHLY_RATE[s.service]) / 1000) * 1000;

/** What a contract says about the sites it covers. */
export function contractTerms(
  sites: ContractSite[],
): Pick<ContractRow, 'scope' | 'monthly' | 'dailySites'> {
  const labels = [...new Set(sites.map((s) => s.service))].map((s, i) =>
    i === 0 ? BOOKING_SERVICE_LABELS[s] : BOOKING_SERVICE_LABELS[s].toLowerCase(),
  );
  return {
    scope: `${labels.join(' and ')}, ${sites.reduce((sum, s) => sum + s.staff, 0)} staff`,
    monthly: sites.reduce((sum, s) => sum + siteMonthly(s), 0),
    dailySites: sites.filter((s) => s.service === 'daily-housekeeping').length,
  };
}

/** Ending soonest first, then by id. */
export const byEnd = (a: ContractRow, b: ContractRow) =>
  a.end.localeCompare(b.end) || a.id.localeCompare(b.id);

export function contractMatches(row: ContractRow, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return [row.id, row.customerName, row.scope].some((t) => t.toLowerCase().includes(needle));
}

export function contractCounts(rows: ContractRow[]): Record<ContractStatus, number> {
  return Object.fromEntries(
    CONTRACT_STATUSES.map((s) => [s, rows.filter((r) => r.status === s).length]),
  ) as Record<ContractStatus, number>;
}

/** The figures above the list. They ignore the list's search. */
export function contractSummary(rows: ContractRow[]): ContractSummary {
  const sum = (list: ContractRow[]) => list.reduce((s, r) => s + r.monthly, 0);
  const active = rows.filter((r) => r.status === 'active');
  const renewing = rows.filter((r) => r.status === 'renewing');
  return {
    total: rows.length,
    counts: contractCounts(rows),
    activeDailySites: active.reduce((s, r) => s + r.dailySites, 0),
    monthlyRecurring: sum(active) + sum(renewing),
    renewingValue: sum(renewing),
  };
}

/** The contract that already covers this site on some day of the term, if there is one. */
export function overlappingContract(
  rows: ContractRow[],
  siteId: string,
  start: string,
  end: string,
): ContractRow | undefined {
  return rows.find((r) => r.siteIds.includes(siteId) && r.start <= end && r.end >= start);
}

/** The next id after the ones in use: "CT-143". */
export function nextContractId(ids: string[]): string {
  return `CT-${Math.max(0, ...ids.map((id) => Number(id.replace('CT-', '')) || 0)) + 1}`;
}

/** Whole months a term covers, both days included: 16 Dec 2025 to 15 Dec 2026 is 12. */
export function termMonths(start: string, end: string): number {
  const [y1, m1, d1] = start.split('-').map(Number);
  const [y2, m2, d2] = end.split('-').map(Number);
  return Math.max(1, (y2 - y1) * 12 + (m2 - m1) + (d2 >= d1 ? 1 : 0));
}

/** How much of the term has passed today, 0 to 100. */
export function termProgress(start: string, end: string, today: string): number {
  const days = daysBetween(start, end) + 1;
  return Math.min(100, Math.max(0, (daysBetween(start, today) / days) * 100));
}

/** The first of the next month: contracts are billed on the 1st. null once the term is over. */
export function nextBilling(c: Pick<ContractRow, 'start' | 'end'>, today: string): string | null {
  const from = c.start > today ? shiftDays(c.start, -1) : today;
  const [y, m] = from.split('-').map(Number);
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${pad(m + 1)}-01`;
  return next <= c.end ? next : null;
}
const pad = (n: number) => String(n).padStart(2, '0');
