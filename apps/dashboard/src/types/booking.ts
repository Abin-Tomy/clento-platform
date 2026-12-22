import type { PageInfo } from './list';
import type { PaymentMethod } from './order';

export type ServiceId = 'daily-housekeeping' | 'deep-cleaning' | 'washroom-care';

/**
 * new: no staff yet. assigned: staffed, not started. in-progress: start time reached.
 * completed: done. A booking is 'new' exactly when staffIds is empty.
 */
export type BookingStatus = 'new' | 'assigned' | 'in-progress' | 'completed';

export interface Booking {
  id: string;
  customerId: string;
  service: ServiceId;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  /** Booked 24-hour start time, HH:MM. */
  startTime: string;
  /** Empty while the booking still needs staff. */
  staffIds: string[];
  /** Price in rupees. */
  amount: number;
  /** Payment method (Finance, Payment methods card). */
  method?: PaymentMethod;
  /** Unassigned bookings: how many people the job needs (by service type). */
  staffNeeded?: number;
  /** Unassigned bookings: when the booking came in, local ISO "YYYY-MM-DDTHH:mm" (notifications). */
  createdAt?: string;
  status: BookingStatus;
  /** Flagged by the customer or ops as urgent (new bookings only). */
  urgent?: boolean;
  /** In progress: whether the crew has checked in on site. 'on-the-way' after the start time means late. */
  checkIn?: 'on-site' | 'on-the-way';
  /** In progress and on site: when work actually started, HH:MM. */
  startedAt?: string;
  /** Completed: when the crew finished, HH:MM. */
  doneAt?: string;
  /** Completed: customer rating out of 5, if given. */
  rating?: number;
  /** Booked in this session (New booking): the customer's site it is for. */
  siteId?: string;
  /** Booked in this session: how soon it is needed. urgent and instant also set urgent. */
  urgency?: BookingUrgency;
  /** Booked in this session: notes for the crew. */
  notes?: string;
}

/** scheduled: a normal booking. instant: needs a crew today, as soon as possible. urgent: flagged. */
export type BookingUrgency = 'scheduled' | 'instant' | 'urgent';

/** A booking made in this session, with what its rows show (no lookups needed on the client). */
export interface NewBooking extends Booking {
  customerName: string;
  area: string;
  /** The site's address. */
  address: string;
}

/** Bookings per service on one day, for days without individual records. */
export interface BookingCount {
  date: string;
  dailyHousekeeping: number;
  deepCleaning: number;
  washroomCare: number;
}

/** The day filter on the bookings page, relative to today. */
export type BookingDay = 'yesterday' | 'today' | 'tomorrow';

/** Bookings page views (05-bookings tabs). */
export type BookingView = 'board' | 'list' | 'calendar' | 'map';

/** Filters shared by the board and the list. Every field is already validated. */
export interface BookingFilter {
  day: BookingDay;
  /** null: all services. */
  service: ServiceId | null;
  /** Free-text search over reference, customer, area, service and staff names. Trimmed; '' for none. */
  q: string;
}

/** One booking, shaped for display. Times stay HH:MM; the UI formats them. */
export interface BookingRow {
  id: string;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  /** Display reference, e.g. "#BK-3406". */
  ref: string;
  customerId: string;
  customerName: string;
  area: string;
  /** Where the crew goes, on one line. */
  address: string;
  service: ServiceId;
  serviceLabel: string;
  day: BookingDay;
  startTime: string;
  status: BookingStatus;
  staff: { id: string; name: string }[];
  amount: number;
  urgent: boolean;
  checkIn: 'on-site' | 'on-the-way' | null;
  startedAt: string | null;
  doneAt: string | null;
  rating: number | null;
  /** Unassigned bookings: how many people the job needs. */
  staffNeeded: number | null;
  /** Notes for the crew. */
  notes: string | null;
}

/** Someone put on a booking in this session (Assign staff). */
export interface AssignedPerson {
  id: string;
  name: string;
}

export type BookingStatusCounts = Record<BookingStatus, number>;

export interface BookingBoardColumn {
  status: BookingStatus;
  label: string;
  rows: BookingRow[];
}

export interface BookingBoard {
  columns: BookingBoardColumn[];
  total: number;
}

export interface BookingList {
  rows: BookingRow[];
  /** Paging over the rows matching the filter and status. */
  info: PageInfo;
  /** Per status for the filter, ignoring the status tab, so the tab counts stay put. */
  counts: BookingStatusCounts;
  /** All statuses for the filter. Equals the sum of counts. */
  countAll: number;
}

/** Today's header line: "34 today · 3 need staff · 1 running late". */
export interface BookingSummary {
  today: number;
  needStaff: number;
  runningLate: number;
  /** Open bookings needing action today: new + assigned + in progress. The rail badge. */
  open: number;
}
