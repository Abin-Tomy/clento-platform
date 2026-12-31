import type { ServiceId } from './booking';

/** Centre of an area, for straight-line distances (mocks/areas.ts). */
export interface AreaPoint {
  area: string;
  lat: number;
  lng: number;
}

/** A booking that still needs staff (Assign staff, left card). */
export interface NeedsStaffBooking {
  id: string;
  /** "#BK-3430". */
  ref: string;
  customerId: string;
  customerName: string;
  area: string;
  address: string;
  service: ServiceId;
  serviceLabel: string;
  urgent: boolean;
  /** "Today 10:00 am to 12:00 pm". */
  window: string;
  /** Booking window, HH:MM 24-hour (end = start plus the service's usual length). */
  start: string;
  end: string;
  staffNeeded: number;
  point: { lat: number; lng: number };
}

/** free, busy (on a job now) or on-leave. Busy people can still be picked. */
export type CandidateStatus = 'free' | 'busy' | 'on-leave';

/** One person in "Available staff near …" for one booking. */
export interface StaffCandidate {
  id: string;
  name: string;
  role: string;
  /** null: no ratings yet. */
  rating: number | null;
  /** Straight-line km from where the person is now to the booking's area, one decimal. */
  distanceKm: number;
  status: CandidateStatus;
  /** Busy: when the current job ends, HH:MM 24-hour. */
  busyUntil: string | null;
  /** Where the distance is measured from: the current site's area, or the hub. */
  fromArea: string;
  point: { lat: number; lng: number };
}

export interface AssignStaffData {
  bookings: NeedsStaffBooking[];
  /** Candidates per booking id, nearest first, then best rated. */
  candidates: Record<string, StaffCandidate[]>;
  /** Everyone who can be sent, without distances: bookings made in this session rank them. */
  people: Omit<StaffCandidate, 'distanceKm'>[];
  /** Area centres by area name, and the hub's, for those bookings' distances. */
  points: Record<string, { lat: number; lng: number }>;
  hubPoint: { lat: number; lng: number };
  /** The hub's area name: where people without a site start from. */
  hubArea: string;
}

/** What automatic assigning proposes for one booking. */
export interface AssignPlan {
  booking: NeedsStaffBooking;
  /** Everyone it needs, or nobody while people are missing. */
  people: StaffCandidate[];
  /** How many people short; 0 when it can be assigned. */
  missing: number;
}
