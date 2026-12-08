import 'server-only';
import { contracts } from '@/mocks/contracts';
import { customers } from '@/mocks/customers';
import { sites } from '@/mocks/sites';
import type { ServiceId } from '@/types/booking';
import type {
  ContractList,
  ContractListQuery,
  ContractRecord,
  ContractRow,
  ContractStatus,
  ContractSummary,
} from '@/types/contract';
import type { CustomerKind } from '@/types/customer';
import { paginate, pageSlice } from '@/lib/list';
import { BOOKING_SERVICE_LABELS } from './bookings';
import { TODAY, shiftDays } from './today';

/*
 * Contracts (13). Status follows from the dates against today (4 Dec 2026):
 *   draft    starts after today
 *   expired  ended before today
 *   renewing ends within 30 days after today and is not renewed
 *   active   everything else that has started (including renewed contracts ending soon)
 * Scope and monthly value follow from the sites covered: their services (the bookings data's
 * service types) and crew sizes, at a monthly rate per person per service.
 */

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
  active: 'Active',
  renewing: 'Renewing soon',
  draft: 'Draft',
  expired: 'Expired',
};

/** Rupees per person per month, by service. */
const MONTHLY_RATE: Record<ServiceId, number> = {
  'daily-housekeeping': 26000,
  'washroom-care': 18000,
  'deep-cleaning': 22000,
};
const RENEWAL_WINDOW_DAYS = 30;
const windowEnd = shiftDays(TODAY, RENEWAL_WINDOW_DAYS);

export function contractStatus(c: ContractRecord): ContractStatus {
  if (c.start > TODAY) return 'draft';
  if (c.end < TODAY) return 'expired';
  if (c.end <= windowEnd && !c.renewed) return 'renewing';
  return 'active';
}

const siteById = new Map(sites.map((s) => [s.id, s]));
const customerById = new Map(customers.map((c) => [c.id, c]));

const rows: ContractRow[] = contracts.map((c) => {
  const covered = c.siteIds.map((id) => {
    const site = siteById.get(id);
    if (!site || site.customerId !== c.customerId)
      throw new Error(`Contract ${c.id}: site ${id} is not a site of ${c.customerId}`);
    return site;
  });
  const customer = customerById.get(c.customerId);
  if (!customer) throw new Error(`Contract ${c.id}: unknown customer ${c.customerId}`);
  const services = [...new Set(covered.map((s) => s.service))];
  const staff = covered.reduce((sum, s) => sum + s.staff, 0);
  const labels = services.map((s, i) =>
    i === 0 ? BOOKING_SERVICE_LABELS[s] : BOOKING_SERVICE_LABELS[s].toLowerCase(),
  );
  return {
    id: c.id,
    customerId: c.customerId,
    customerName: customer.name,
    scope: `${labels.join(' and ')}, ${staff} staff`,
    start: c.start,
    end: c.end,
    status: contractStatus(c),
    monthly: covered.reduce(
      (sum, s) => sum + Math.round((s.staff * MONTHLY_RATE[s.service]) / 1000) * 1000,
      0,
    ),
    dailySites: covered.filter((s) => s.service === 'daily-housekeeping').length,
  };
});

/** Ending soonest first within a tab, then by id. */
const sorted = [...rows].sort((a, b) => a.end.localeCompare(b.end) || a.id.localeCompare(b.id));

function matches(row: ContractRow, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return [row.id, row.customerName, row.scope].some((t) => t.toLowerCase().includes(needle));
}

function countBy(list: ContractRow[]): Record<ContractStatus, number> {
  return Object.fromEntries(
    CONTRACT_STATUSES.map((s) => [s, list.filter((r) => r.status === s).length]),
  ) as Record<ContractStatus, number>;
}

/*
 * Customer kind (step 13): a customer is Contract while at least one of their contracts is in
 * force (Active or Renewing), otherwise Retail. Draft and Expired contracts do not count, so
 * every Contract customer has a row in the Active or Renewing soon tab of /contracts.
 */
const IN_FORCE: readonly ContractStatus[] = ['active', 'renewing'];
const contractCustomers = new Set(
  rows.filter((r) => IN_FORCE.includes(r.status)).map((r) => r.customerId),
);

export function customerKind(customerId: string): CustomerKind {
  return contractCustomers.has(customerId) ? 'contract' : 'retail';
}

/** Every contract with its worked-out status. Overview and the Contracts page both read this. */
export async function getContracts(): Promise<ContractRow[]> {
  return rows;
}

export async function getContractSummary(): Promise<ContractSummary> {
  const sum = (list: ContractRow[]) => list.reduce((s, r) => s + r.monthly, 0);
  const active = rows.filter((r) => r.status === 'active');
  const renewing = rows.filter((r) => r.status === 'renewing');
  return {
    total: rows.length,
    counts: countBy(rows),
    activeDailySites: active.reduce((s, r) => s + r.dailySites, 0),
    monthlyRecurring: sum(active) + sum(renewing),
    renewingValue: sum(renewing),
  };
}

export async function getContractList(query: ContractListQuery): Promise<ContractList> {
  const matching = sorted.filter((r) => matches(r, query.q));
  const inTab = matching.filter((r) => r.status === query.status);
  const info = paginate(inTab.length, query.page, query.pageSize);
  return { rows: pageSlice(inTab, info), info, counts: countBy(matching) };
}
