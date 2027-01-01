import 'server-only';
import { customerStaff as customerStaffRecords } from '@/mocks/customerStaff';
import { customers } from '@/mocks/customers';
import { sites } from '@/mocks/sites';
import { staffProfiles } from '@/mocks/staffProfiles';
import { formatDate } from '@/lib/format';
import type {
  CustomerStaff,
  ShiftRecord,
  StaffDetail,
  StaffFacts,
  StaffProfile,
  StaffShift,
} from '@/types/staff';
import { getStaffData } from './staff';
import { shiftName } from './staffRules';

/*
 * One person's page: general details, the shifts they worked and the pictures of the work, for
 * Clento's staff and for the workers customers added themselves. Shifts come from the customer
 * app, which is not built: the records are samples (src/mocks/staffProfiles.ts).
 */

const siteById = new Map(sites.map((s) => [s.id, s]));
const customerName = new Map(customers.map((c) => [c.id, c.name]));
const profileById = new Map(staffProfiles.map((p) => [p.staffId, p]));

export const customerStaff: CustomerStaff[] = customerStaffRecords.map((p) => {
  const site = siteById.get(p.siteId);
  const name = customerName.get(p.customerId);
  if (!site || !name || site.customerId !== p.customerId)
    throw new Error(`${p.id}: ${p.siteId} is not a site of ${p.customerId}`);
  if (p.enrolledOn === null && p.invitation.status !== 'not-sent')
    throw new Error(`${p.id}: invited before enrolling`);
  return { ...p, customerName: name, siteName: site.label };
});

export async function getCustomerStaff(): Promise<CustomerStaff[]> {
  return customerStaff;
}

function toShift(staffId: string, s: ShiftRecord): StaffShift {
  const site = s.siteId === null ? undefined : siteById.get(s.siteId);
  const customer = site ? customerName.get(site.customerId) : undefined;
  if (s.siteId !== null && !customer) throw new Error(`${staffId}: unknown site ${s.siteId}`);
  return {
    id: `${staffId}-${s.date}-${s.start}`,
    date: s.date,
    start: s.start,
    end: s.end,
    section: s.section,
    state: s.state,
    scene: s.scene,
    name: shiftName(s.start),
    place: customer ?? (s.section === 'Delivery' ? 'Deliveries' : 'Main warehouse'),
    assignedBy: customer ?? 'Clento',
    byCustomer: customer !== undefined,
  };
}

function facts(staffId: string): StaffFacts | null {
  const p = profileById.get(staffId);
  if (!p) return null;
  const { email, address, bornOn, bloodGroup, languages, experience, emergency } = p;
  return { email, address, bornOn, bloodGroup, languages, experience, emergency };
}

/** Newest first. */
const shiftsOf = (staffId: string) =>
  (profileById.get(staffId)?.shifts ?? [])
    .map((s) => toShift(staffId, s))
    .sort((a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start));

/** Shifts anyone with a page worked at a customer's sites, as on their own page. */
export function recordedShifts(customerId: string): { staffId: string; shift: StaffShift }[] {
  return staffProfiles.flatMap(({ staffId, shifts }) =>
    shifts.flatMap((s) => {
      const site = s.siteId === null ? undefined : siteById.get(s.siteId);
      return site?.customerId === customerId
        ? [{ staffId, shift: { ...toShift(staffId, s), place: site.label } }]
        : [];
    }),
  );
}

/** A customer's worker as the staff page shows a person. */
function asPerson(p: CustomerStaff): StaffDetail {
  const shifts = shiftsOf(p.id);
  const working = shifts.some((s) => s.state === 'in-progress');
  return {
    id: p.id,
    name: p.name,
    shortName: p.name.split(' ')[0],
    role: p.role,
    code: p.id.replace('cst-', 'CS-01'),
    status: working ? 'on-duty' : 'available',
    siteId: p.siteId,
    siteName: p.customerName,
    attendance: null,
    rating: p.rating,
    jobs30: shifts.filter((s) => s.state === 'done').length,
    joined: formatDate(p.addedOn, 'monthYear'),
    phone: p.phone,
    skills: p.skills,
    documents: p.documents,
    week: [],
  };
}

export async function getStaffProfile(id: string): Promise<StaffProfile | null> {
  const customers = customerStaff.find((p) => p.id === id);
  const person = customers ? asPerson(customers) : (await getStaffData()).find((p) => p.id === id);
  if (!person) return null;
  return {
    person,
    facts: facts(id),
    shifts: shiftsOf(id),
    customerStaff: customers ?? null,
  };
}

export async function getStaffProfileIds(): Promise<string[]> {
  return [...(await getStaffData()).map((p) => p.id), ...customerStaff.map((p) => p.id)];
}
