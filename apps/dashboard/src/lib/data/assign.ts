import 'server-only';
import { HUB_AREA, areaPoints } from '@/mocks/areas';
import { bookings } from '@/mocks/bookings';
import { customers } from '@/mocks/customers';
import { sites } from '@/mocks/sites';
import type { AssignStaffData, CandidateStatus, NeedsStaffBooking } from '@/types/assign';
import {
  SERVICE_HOURS,
  bookingWindow,
  byUrgencyThenStart,
  plusHours,
  rankCandidates,
  type CandidateBase,
} from './assignRules';
import { bookingRef } from './bookingRules';
import { BOOKING_SERVICE_LABELS } from './bookings';
import { NOW_TIME } from './orders';
import { DRIVER_ROLE, getStaff } from './staff';
import { TODAY } from './today';

/*
 * Assign staff (06). The left list is today's bookings with no staff: the same records the
 * Bookings board's New column and Overview's "need staff" count use. Candidates are the
 * housekeeping staff from getStaff() (drivers and store packers do not clean):
 *   distance  straight line from where the person is now (their current site's area, or the
 *             Hitec City hub without a site) to the booking's area, in km to one decimal
 *   status    on leave; busy while one of today's jobs runs past now (14:10), until it ends;
 *             otherwise free
 *   order     nearest first, then best rated, then name
 */

const NON_CLEANING_ROLES = [DRIVER_ROLE, 'Store packer'];

const pointByArea = new Map(areaPoints.map((p) => [p.area, p]));
const customerById = new Map(customers.map((c) => [c.id, c]));
const siteById = new Map(sites.map((s) => [s.id, s]));

function pointOf(area: string): { lat: number; lng: number } {
  const p = pointByArea.get(area) ?? pointByArea.get(HUB_AREA);
  if (!p) throw new Error(`No coordinates for ${area}`);
  return { lat: p.lat, lng: p.lng };
}

const todays = bookings.filter((b) => b.date === TODAY);

/** When each person's job running at 14:10 ends (the latest, if several overlap). */
const busyUntil = new Map<string, string>();
for (const b of todays) {
  if (b.status !== 'in-progress' && b.status !== 'assigned') continue;
  const end = plusHours(b.startTime, SERVICE_HOURS[b.service]);
  if (b.startTime > NOW_TIME || end <= NOW_TIME) continue;
  for (const id of b.staffIds) {
    const current = busyUntil.get(id);
    if (!current || end > current) busyUntil.set(id, end);
  }
}

function needsStaff(): NeedsStaffBooking[] {
  return todays
    .filter((b) => b.staffIds.length === 0)
    .map((b) => {
      const customer = customerById.get(b.customerId);
      if (!customer) throw new Error(`Booking ${b.id}: unknown customer ${b.customerId}`);
      if (b.staffNeeded === undefined) throw new Error(`Booking ${b.id}: no staffNeeded`);
      const end = plusHours(b.startTime, SERVICE_HOURS[b.service]);
      return {
        id: b.id,
        ref: bookingRef(b.id),
        customerId: customer.id,
        customerName: customer.name,
        area: customer.area,
        address:
          customer.address ??
          sites.find((x) => x.customerId === customer.id)?.address ??
          `${customer.area}, Hyderabad`,
        service: b.service,
        serviceLabel: BOOKING_SERVICE_LABELS[b.service],
        urgent: b.urgent ?? false,
        window: bookingWindow(b.startTime, end),
        start: b.startTime,
        end,
        staffNeeded: b.staffNeeded,
        point: pointOf(customer.area),
      };
    })
    .sort(byUrgencyThenStart);
}

export async function getAssignStaffData(): Promise<AssignStaffData> {
  const list = needsStaff();
  const staffPeople = (await getStaff()).filter((s) => !NON_CLEANING_ROLES.includes(s.role));
  const people: CandidateBase[] = staffPeople.map((s) => {
    const site = s.siteId ? siteById.get(s.siteId) : undefined;
    const fromArea = site ? (customerById.get(site.customerId)?.area ?? HUB_AREA) : HUB_AREA;
    const until = busyUntil.get(s.id) ?? null;
    const status: CandidateStatus = s.status === 'on-leave' ? 'on-leave' : until ? 'busy' : 'free';
    return {
      id: s.id,
      name: s.name,
      role: s.role,
      rating: s.rating,
      status,
      busyUntil: status === 'busy' ? until : null,
      fromArea,
      point: pointOf(fromArea),
    };
  });
  const candidates = Object.fromEntries(
    list.map((booking) => [booking.id, rankCandidates(people, booking.point)]),
  );
  return {
    bookings: list,
    candidates,
    people,
    points: Object.fromEntries(areaPoints.map((p) => [p.area, { lat: p.lat, lng: p.lng }])),
    hubPoint: pointOf(HUB_AREA),
  };
}
