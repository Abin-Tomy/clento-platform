import 'server-only';
import { bookings } from '@/mocks/bookings';
import { customers } from '@/mocks/customers';
import { sites } from '@/mocks/sites';
import { staff } from '@/mocks/staff';
import type { StaffDetail, StaffMember, StaffRow } from '@/types/staff';
import { formatDate } from '@/lib/format';
import { DRIVER_ROLE, byStatusThenCode } from './staffRules';
import { TODAY, shiftDays } from './today';

/*
 * Staff (15): the same people the Bookings board, Overview and Assign staff use (src/mocks/staff).
 * Jobs (30 days) = completed bookings in the bookings data the person was assigned to, dated in
 * the 30 days up to today. Attendance and rating are stored figures. Tabs, filters and figures
 * are in staffRules.ts, so the page applies them to people added in this session too.
 */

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

const rows: StaffRow[] = staff.map(toRow).sort(byStatusThenCode);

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

/** Everyone with what the panel shows, in list order, for the Staff page. */
export async function getStaffData(): Promise<StaffDetail[]> {
  return rows.map(detail);
}

/** Staff with the Driver role: the Delivery executive choices on an order. */
export async function getDrivers(): Promise<{ id: string; name: string; phone: string }[]> {
  return rows
    .filter((r) => r.role === DRIVER_ROLE)
    .map(detail)
    .map(({ id, name, phone }) => ({ id, name, phone }));
}
