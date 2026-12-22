/*
 * Assign staff rules shared by the server data layer and the browser (bookings made in this
 * session join the list there). Pure functions: no mock imports and no 'server-only'.
 */
import { formatTime } from '@/lib/format';
import type { AssignStaffData, NeedsStaffBooking, StaffCandidate } from '@/types/assign';
import type { StaffRow } from '@/types/staff';
import type { NewBooking, ServiceId } from '@/types/booking';
import { BOOKING_SERVICE_LABELS, bookingRef } from './bookingRules';
import { NON_CLEANING_ROLES } from './staffRules';

/** Usual length of a job, in hours, by service: sets each booking's window. */
export const SERVICE_HOURS: Record<ServiceId, number> = {
  'daily-housekeeping': 8,
  'deep-cleaning': 5,
  'washroom-care': 2,
};

const pad = (n: number) => String(n).padStart(2, '0');

export function plusHours(hhmm: string, hours: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = h * 60 + m + hours * 60;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/** "10:00 am" with a non-breaking space, so a wrapped line never splits a time. */
const unbroken = (time: string) => time.replace(' ', ' ');

/** "Today 10:00 am to 12:00 pm". */
export const bookingWindow = (start: string, end: string) =>
  `Today ${unbroken(formatTime(start))} to ${unbroken(formatTime(end))}`;

/** Great-circle distance in km, rounded to one decimal. */
export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

/** Urgent first, then by start time. */
export const byUrgencyThenStart = (a: NeedsStaffBooking, b: NeedsStaffBooking) =>
  Number(b.urgent) - Number(a.urgent) || a.start.localeCompare(b.start) || a.id.localeCompare(b.id);

/** A person as a candidate for a job at `point`. */
export type CandidateBase = Omit<StaffCandidate, 'distanceKm'>;

/** Candidates for a job at `point`: nearest first, then best rated, then name. */
export function rankCandidates(
  people: CandidateBase[],
  point: { lat: number; lng: number },
): StaffCandidate[] {
  return people
    .map((p) => ({ ...p, distanceKm: km(p.point, point) }))
    .sort(
      (a, b) =>
        a.distanceKm - b.distanceKm ||
        (b.rating ?? 0) - (a.rating ?? 0) ||
        a.name.localeCompare(b.name),
    );
}

/** Adds the people added in this session who clean: free, starting from the hub. */
export function withSessionStaff(
  data: AssignStaffData,
  session: StaffRow[],
  hubArea: string,
): AssignStaffData {
  const added = session
    .filter((s) => !NON_CLEANING_ROLES.includes(s.role))
    .map((s): CandidateBase => ({
      id: s.id,
      name: s.name,
      role: s.role,
      rating: s.rating,
      status: s.status === 'on-leave' ? 'on-leave' : 'free',
      busyUntil: null,
      fromArea: hubArea,
      point: data.hubPoint,
    }));
  if (added.length === 0) return data;
  const people = [...data.people, ...added];
  return {
    ...data,
    people,
    candidates: Object.fromEntries(
      data.bookings.map((b) => [b.id, rankCandidates(people, b.point)]),
    ),
  };
}

/**
 * The list with today's bookings made in this session added: they have no staff yet. Their
 * area's point comes from `points` (the hub's when the area has none).
 */
export function withSessionBookings(
  data: AssignStaffData,
  session: NewBooking[],
  today: string,
): AssignStaffData {
  const todays = session.filter((b) => b.date === today);
  if (todays.length === 0) return data;
  const candidates = { ...data.candidates };
  const added = todays.map((b): NeedsStaffBooking => {
    const end = plusHours(b.startTime, SERVICE_HOURS[b.service]);
    const point = data.points[b.area] ?? data.hubPoint;
    candidates[b.id] = rankCandidates(data.people, point);
    return {
      id: b.id,
      ref: bookingRef(b.id),
      customerId: b.customerId,
      customerName: b.customerName,
      area: b.area,
      address: b.address,
      service: b.service,
      serviceLabel: BOOKING_SERVICE_LABELS[b.service],
      urgent: b.urgent ?? false,
      window: bookingWindow(b.startTime, end),
      start: b.startTime,
      end,
      staffNeeded: b.staffNeeded ?? 1,
      point,
    };
  });
  return {
    ...data,
    bookings: [...data.bookings, ...added].sort(byUrgencyThenStart),
    candidates,
  };
}
