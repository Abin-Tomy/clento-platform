import 'server-only';
import { bookings } from '@/mocks/bookings';
import { customers } from '@/mocks/customers';
import { sites } from '@/mocks/sites';
import { staff } from '@/mocks/staff';
import type {
  StaffDetail,
  StaffList,
  StaffListQuery,
  StaffMember,
  StaffRow,
  StaffStatus,
  StaffSummary,
  StaffTab,
} from '@/types/staff';
import { formatDate } from '@/lib/format';
import { paginate, pageSlice } from '@/lib/list';
import { TODAY, shiftDays } from './today';

/*
 * Staff (15): the same people the Bookings board, Overview and Assign staff use (src/mocks/staff).
 * Jobs (30 days) = completed bookings in the bookings data the person was assigned to, dated in
 * the 30 days up to today. Attendance and rating are stored figures.
 */

export const STAFF_TABS: readonly StaffTab[] = [
  'all',
  'on-duty',
  'on-leave',
  'supervisors',
  'drivers',
];
export const STAFF_TAB_LABELS: Record<StaffTab, string> = {
  all: 'All staff',
  'on-duty': 'On duty',
  'on-leave': 'On leave',
  supervisors: 'Supervisors',
  drivers: 'Drivers',
};
export const STAFF_STATUS_LABELS: Record<StaffStatus, string> = {
  'on-duty': 'On duty',
  'on-the-way': 'On the way',
  available: 'Available',
  'on-leave': 'On leave',
};
/** Roles counted as supervisors and drivers for the tabs. */
const SUPERVISOR_ROLES = ['Housekeeping lead'];
export const DRIVER_ROLE = 'Driver';

const STATUS_ORDER: StaffStatus[] = ['on-duty', 'on-the-way', 'available', 'on-leave'];
const windowStart = shiftDays(TODAY, -29);

const siteById = new Map(sites.map((s) => [s.id, s]));
const customerById = new Map(customers.map((c) => [c.id, c]));
const siteName = (id: string | null) => {
  const site = id ? siteById.get(id) : undefined;
  return site ? (customerById.get(site.customerId)?.name ?? 'Unassigned') : 'Unassigned';
};

function toRow(s: StaffMember): StaffRow {
  return {
    id: s.id,
    name: s.name,
    shortName: s.shortName,
    role: s.role,
    code: s.code,
    status: s.status,
    siteId: s.siteId,
    siteName: siteName(s.siteId),
    attendance: s.attendance,
    rating: s.rating,
    jobs30: bookings.filter(
      (b) =>
        b.status === 'completed' &&
        b.staffIds.includes(s.id) &&
        b.date >= windowStart &&
        b.date <= TODAY,
    ).length,
  };
}

const rows: StaffRow[] = staff
  .map(toRow)
  .sort(
    (a, b) =>
      STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) ||
      a.code.localeCompare(b.code),
  );

const IN_TAB: Record<StaffTab, (r: StaffRow) => boolean> = {
  all: () => true,
  'on-duty': (r) => r.status === 'on-duty',
  'on-leave': (r) => r.status === 'on-leave',
  supervisors: (r) => SUPERVISOR_ROLES.includes(r.role),
  drivers: (r) => r.role === DRIVER_ROLE,
};

function matches(row: StaffRow, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return [row.name, row.role, row.code, row.siteName].some((t) => t.toLowerCase().includes(needle));
}

function detail(row: StaffRow): StaffDetail {
  const s = staff.find((x) => x.id === row.id)!;
  return {
    ...row,
    joined: formatDate(s.joinedOn, 'monthYear'),
    phone: s.phone,
    skills: s.skills,
    documents: s.documents,
    week: s.week,
  };
}

/** Every person, in list order (on duty first). Overview and the order dispatch read this. */
export async function getStaff(): Promise<StaffRow[]> {
  return rows;
}

export async function getStaffSummary(): Promise<StaffSummary> {
  const placed = [...new Set(rows.map((r) => r.siteId).filter((id): id is string => id !== null))];
  return {
    total: rows.length,
    sites: placed.length,
    roles: [...new Set(rows.map((r) => r.role))].sort(),
    siteOptions: placed
      .map((id) => ({ id, name: siteName(id) }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export async function getStaffList(query: StaffListQuery): Promise<StaffList> {
  const matching = rows.filter(
    (r) =>
      matches(r, query.q) &&
      (query.role === null || r.role === query.role) &&
      (query.site === null ||
        (query.site === 'unassigned' ? r.siteId === null : r.siteId === query.site)),
  );
  const counts = Object.fromEntries(
    STAFF_TABS.map((tab) => [tab, matching.filter(IN_TAB[tab]).length]),
  ) as Record<StaffTab, number>;
  const inTab = matching.filter(IN_TAB[query.tab]);
  const at = query.selected ? inTab.findIndex((r) => r.id === query.selected) : -1;
  const page = !query.pageGiven && at >= 0 ? Math.floor(at / query.pageSize) + 1 : query.page;
  const info = paginate(inTab.length, page, query.pageSize);
  const pageRows = pageSlice(inTab, info);
  const chosen = pageRows.find((r) => r.id === query.selected) ?? pageRows[0];
  return { rows: pageRows, info, counts, selected: chosen ? detail(chosen) : null };
}

/** Staff with the Driver role: the Delivery executive choices on an order. */
export async function getDrivers(): Promise<{ id: string; name: string }[]> {
  return rows.filter((r) => r.role === DRIVER_ROLE).map(({ id, name }) => ({ id, name }));
}
