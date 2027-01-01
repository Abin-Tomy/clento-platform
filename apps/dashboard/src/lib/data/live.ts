import 'server-only';
import { bookings } from '@/mocks/bookings';
import { customers } from '@/mocks/customers';
import { livePlaces, livePositions } from '@/mocks/livePositions';
import { sites } from '@/mocks/sites';
import { locations } from '@/mocks/stock';
import { stores } from '@/mocks/stores';
import type { Booking } from '@/types/booking';
import type { LiveJob, LiveMapData, LivePerson, LiveStatus } from '@/types/live';
import { BOOKING_SERVICE_LABELS, bookingHref } from './bookingRules';
import { decodePath } from './liveRules';
import { NOW_TIME } from './orders';
import { getStaffData } from './staff';
import { TODAY } from './today';

/*
 * Live map: everyone on duty with their last position (src/mocks/livePositions.ts). Who is at
 * which site comes from Staff, the jobs from today's bookings. People on leave share nothing.
 * TODO(staff app): positions come from Staff location (phase 4), on a channel that pushes them.
 */

/** Minutes without a position after which someone shows as No signal. */
const OFFLINE_AFTER = 10;

const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const todays = bookings.filter((b) => b.date === TODAY);

function jobOf(b: Booking | undefined): LiveJob | null {
  if (!b) return null;
  return {
    service: BOOKING_SERVICE_LABELS[b.service],
    start: b.startTime,
    customer: customers.find((c) => c.id === b.customerId)?.name ?? '',
    href: bookingHref(b.id, 'today'),
  };
}

function placeOf(placeId: string | undefined, siteId: string | null): LivePerson['place'] {
  const store = stores.find((s) => s.id === placeId);
  if (store)
    return { id: store.id, name: store.name, address: store.address, href: `/stores/${store.id}` };
  const warehouse = locations.find((l) => l.id === placeId);
  if (warehouse) {
    const address = livePlaces.find((p) => p.id === placeId)?.address ?? '';
    return { id: warehouse.id, name: warehouse.short, address, href: '/inventory' };
  }
  const site = sites.find((s) => s.id === siteId);
  const customer = customers.find((c) => c.id === site?.customerId);
  if (!site || !customer) throw new Error(`Live map: no place for ${placeId ?? siteId}`);
  return {
    id: site.id,
    name: customer.name,
    address: site.address,
    href: `/customers/${customer.id}`,
  };
}

const ORDER: LiveStatus[] = ['on-the-way', 'on-site', 'available', 'offline'];

export async function getLiveMapData(): Promise<LiveMapData> {
  const staff = new Map((await getStaffData()).map((s) => [s.id, s]));
  const people = livePositions.map((r): LivePerson => {
    const s = staff.get(r.staffId);
    if (!s || s.status === 'on-leave') throw new Error(`Live map: ${r.staffId} is not on duty`);
    const path = r.trip ? decodePath(r.trip.route) : [];
    const point = r.point ?? path[0];
    if (!point) throw new Error(`Live map: no position for ${r.staffId}`);
    const own = todays.filter((b) => b.staffIds.includes(s.id));
    const customerId = sites.find((x) => x.id === s.siteId)?.customerId;
    const late = minutes(NOW_TIME) - minutes(r.seenAt) > OFFLINE_AFTER;
    return {
      id: s.id,
      name: s.name,
      role: s.role,
      phone: s.phone,
      status: late ? 'offline' : r.trip ? 'on-the-way' : s.siteId ? 'on-site' : 'available',
      seenAt: r.seenAt,
      point,
      trip: r.trip ? { path, minutes: r.trip.minutes, done: r.trip.done } : null,
      place: placeOf(r.placeId, s.siteId),
      job: r.placeId
        ? null
        : jobOf(own.find((b) => b.status === 'in-progress' && b.customerId === customerId)),
      next: jobOf(
        own
          .filter((b) => b.status === 'assigned' && b.startTime > NOW_TIME)
          .sort((a, b) => a.startTime.localeCompare(b.startTime))[0],
      ),
    };
  });
  return {
    people: people.sort(
      (a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || a.name.localeCompare(b.name),
    ),
    places: livePlaces.map(({ id, kind, lat, lng }) => ({
      id,
      kind,
      lat,
      lng,
      name: placeOf(id, null).name,
    })),
  };
}

/** Whether someone is on the live map, for the link on their page. */
export async function isOnLiveMap(staffId: string): Promise<boolean> {
  return livePositions.some((r) => r.staffId === staffId);
}
