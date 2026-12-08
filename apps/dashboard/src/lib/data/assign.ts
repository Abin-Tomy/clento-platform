import 'server-only';
import { HUB_AREA, areaPoints } from '@/mocks/areas';
import { bookings } from '@/mocks/bookings';
import { customers } from '@/mocks/customers';
import { sites } from '@/mocks/sites';
import type {
  AssignStaffData,
  CandidateStatus,
  NeedsStaffBooking,
  StaffCandidate,
} from '@/types/assign';
import type { ServiceId } from '@/types/booking';
import { formatTime } from '@/lib/format';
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

/** Usual length of a job, in hours, by service: sets each booking's window. */
const SERVICE_HOURS: Record<ServiceId, number> = {
  'daily-housekeeping': 8,
  'deep-cleaning': 5,
  'washroom-care': 2,
};
const NON_CLEANING_ROLES = [DRIVER_ROLE, 'Store packer'];

const pointByArea = new Map(areaPoints.map((p) => [p.area, p]));
const customerById = new Map(customers.map((c) => [c.id, c]));
const siteById = new Map(sites.map((s) => [s.id, s]));

function pointOf(area: string): { lat: number; lng: number } {
  const p = pointByArea.get(area) ?? pointByArea.get(HUB_AREA);
  if (!p) throw new Error(`No coordinates for ${area}`);
  return { lat: p.lat, lng: p.lng };
}

/** Great-circle distance in km, rounded to one decimal. */
function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** "10:00 am" with a non-breaking space, so a wrapped line never splits a time. */
const unbroken = (time: string) => time.replace(' ', ' ');
function plusHours(hhmm: string, hours: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = h * 60 + m + hours * 60;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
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
    .sort(
      (a, b) =>
        Number(b.urgent ?? false) - Number(a.urgent ?? false) ||
        a.startTime.localeCompare(b.startTime) ||
        a.id.localeCompare(b.id),
    )
    .map((b) => {
      const customer = customerById.get(b.customerId);
      if (!customer) throw new Error(`Booking ${b.id}: unknown customer ${b.customerId}`);
      if (b.staffNeeded === undefined) throw new Error(`Booking ${b.id}: no staffNeeded`);
      const end = plusHours(b.startTime, SERVICE_HOURS[b.service]);
      return {
        id: b.id,
        ref: `#BK-${b.id.replace('bkg-', '')}`,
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
        window: `Today ${unbroken(formatTime(b.startTime))} to ${unbroken(formatTime(end))}`,
        start: b.startTime,
        end,
        staffNeeded: b.staffNeeded,
        point: pointOf(customer.area),
      };
    });
}

export async function getAssignStaffData(): Promise<AssignStaffData> {
  const list = needsStaff();
  const people = (await getStaff()).filter((s) => !NON_CLEANING_ROLES.includes(s.role));
  const candidates: Record<string, StaffCandidate[]> = {};
  for (const booking of list) {
    candidates[booking.id] = people
      .map((s) => {
        const site = s.siteId ? siteById.get(s.siteId) : undefined;
        const fromArea = site ? (customerById.get(site.customerId)?.area ?? HUB_AREA) : HUB_AREA;
        const point = pointOf(fromArea);
        const until = busyUntil.get(s.id) ?? null;
        const status: CandidateStatus =
          s.status === 'on-leave' ? 'on-leave' : until ? 'busy' : 'free';
        return {
          id: s.id,
          name: s.name,
          role: s.role,
          rating: s.rating,
          distanceKm: km(point, booking.point),
          status,
          busyUntil: status === 'busy' ? until : null,
          fromArea,
          point,
        };
      })
      .sort(
        (a, b) =>
          a.distanceKm - b.distanceKm || b.rating - a.rating || a.name.localeCompare(b.name),
      );
  }
  return { bookings: list, candidates };
}
