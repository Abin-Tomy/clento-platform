/*
 * Booking rules shared by the server data layer and the browser (the Bookings page filters its
 * rows here, so bookings made in this session show with the stored ones). Pure functions over
 * plain records: no mock imports and no 'server-only'.
 */
import { paginate, pageSlice } from '@/lib/list';
import type {
  AssignedPerson,
  BookingBoard,
  BookingDay,
  BookingFilter,
  BookingList,
  BookingRow,
  BookingStatus,
  BookingStatusCounts,
  BookingSummary,
  BookingUrgency,
  NewBooking,
  ServiceId,
} from '@/types/booking';

export const BOOKING_STATUSES: readonly BookingStatus[] = [
  'new',
  'assigned',
  'in-progress',
  'completed',
];

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  new: 'New',
  assigned: 'Assigned',
  'in-progress': 'In progress',
  completed: 'Completed',
};

export const BOOKING_SERVICE_LABELS: Record<ServiceId, string> = {
  'daily-housekeeping': 'Daily housekeeping',
  'deep-cleaning': 'Deep cleaning',
  'washroom-care': 'Washroom care',
};

export const BOOKING_SERVICES = Object.keys(BOOKING_SERVICE_LABELS) as ServiceId[];

export const BOOKING_DAYS: readonly BookingDay[] = ['yesterday', 'today', 'tomorrow'];

export const BOOKING_URGENCY_LABELS: Record<BookingUrgency, string> = {
  scheduled: 'Scheduled',
  instant: 'Instant',
  urgent: 'Urgent',
};

/** The day each filter value stands for (getBookingsData sends it from the data layer). */
export type DayDates = Record<BookingDay, string>;

/** Display reference: "#BK-3406". */
export const bookingRef = (id: string) => `#BK-${id.replace('bkg-', '')}`;

/** The Bookings page on a booking's day with its details open. */
export const bookingHref = (id: string, day: BookingDay) =>
  `/bookings?${new URLSearchParams({ ...(day === 'today' ? {} : { day }), b: id })}`;

export function countByStatus(rows: BookingRow[]): BookingStatusCounts {
  const counts = { new: 0, assigned: 0, 'in-progress': 0, completed: 0 };
  for (const row of rows) counts[row.status] += 1;
  return counts;
}

function matches(row: BookingRow, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return [
    row.ref,
    row.id,
    row.customerName,
    row.area,
    row.serviceLabel,
    ...row.staff.map((s) => s.name),
  ].some((field) => field.toLowerCase().includes(needle));
}

/** Rows for the filter (day, service, search), in start-time order. Status is not applied. */
export function filterBookings(
  rows: BookingRow[],
  { day, service, q }: BookingFilter,
): BookingRow[] {
  return rows
    .filter((r) => r.day === day && (service === null || r.service === service))
    .filter((row) => matches(row, q))
    .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.id.localeCompare(b.id));
}

/** Board view: every matching booking, one column per status. Urgent new bookings first. */
export function bookingBoard(rows: BookingRow[]): BookingBoard {
  return {
    total: rows.length,
    columns: BOOKING_STATUSES.map((status) => ({
      status,
      label: BOOKING_STATUS_LABELS[status],
      rows: rows
        .filter((r) => r.status === status)
        .sort((a, b) => Number(b.urgent) - Number(a.urgent)),
    })),
  };
}

/** List view: one page of matching bookings plus per-status counts for the tabs. */
export function bookingList(
  rows: BookingRow[],
  status: BookingStatus | null,
  page: number,
  pageSize: number,
): BookingList {
  const counts = countByStatus(rows);
  const inStatus = status === null ? rows : rows.filter((r) => r.status === status);
  const info = paginate(inStatus.length, page, pageSize);
  return { rows: pageSlice(inStatus, info), info, counts, countAll: rows.length };
}

/**
 * Today's header figures. runningLate: in progress but the crew is not on site yet.
 * open (the rail badge): today's bookings that still need action, i.e. not completed.
 */
export function bookingSummary(today: BookingRow[]): BookingSummary {
  const counts = countByStatus(today);
  return {
    today: today.length,
    needStaff: counts.new,
    runningLate: today.filter((b) => b.status === 'in-progress' && b.checkIn === 'on-the-way')
      .length,
    open: counts.new + counts.assigned + counts['in-progress'],
  };
}

/** A session booking as a board and list row. */
export function newBookingRow(b: NewBooking, dayDates: DayDates): BookingRow {
  const day = (Object.keys(dayDates) as BookingDay[]).find((d) => dayDates[d] === b.date);
  return {
    id: b.id,
    date: b.date,
    ref: bookingRef(b.id),
    customerId: b.customerId,
    customerName: b.customerName,
    area: b.area,
    address: b.address,
    service: b.service,
    serviceLabel: BOOKING_SERVICE_LABELS[b.service],
    day: day ?? 'today',
    startTime: b.startTime,
    status: b.status,
    staff: [],
    amount: b.amount,
    urgent: b.urgent ?? false,
    checkIn: null,
    startedAt: null,
    doneAt: null,
    rating: null,
    staffNeeded: b.staffNeeded ?? null,
    notes: b.notes ?? null,
  };
}

/**
 * Stored rows and this session's, merged (session bookings only on days the page covers). A
 * booking given staff in this session moves from New to Assigned.
 */
export function mergeBookingRows(
  rows: BookingRow[],
  session: NewBooking[],
  assignments: Record<string, AssignedPerson[]>,
  dayDates: DayDates,
): BookingRow[] {
  const dates = new Set(Object.values(dayDates));
  return [
    ...rows,
    ...session.filter((b) => dates.has(b.date)).map((b) => newBookingRow(b, dayDates)),
  ].map((row) =>
    row.status === 'new' && assignments[row.id]
      ? { ...row, status: 'assigned' as const, staff: assignments[row.id], urgent: false }
      : row,
  );
}

// ---- New booking ----

const pad = (n: number) => String(n).padStart(2, '0');

/** Half-hour start times from `from` to `to`, both HH:MM and included. */
function halfHours(from: string, to: string): string[] {
  const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const out: string[] = [];
  for (let m = toMinutes(from); m <= toMinutes(to); m += 30)
    out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  return out;
}

/**
 * Start times a new booking can take, by service: daily housekeeping 7:00 am to 4:00 pm, deep
 * cleaning 7:00 am to 2:00 pm (a long job that must end by evening), washroom care 7:30 am to
 * 5:00 pm. The same windows the stored bookings start in.
 */
export const SERVICE_SLOTS: Record<ServiceId, readonly string[]> = {
  'daily-housekeeping': halfHours('07:00', '16:00'),
  'deep-cleaning': halfHours('07:00', '14:00'),
  'washroom-care': halfHours('07:30', '17:00'),
};

/** Price of a new booking in rupees, by service (the usual price in the stored bookings). */
export const SERVICE_PRICES: Record<ServiceId, number> = {
  'daily-housekeeping': 550,
  'deep-cleaning': 2950,
  'washroom-care': 750,
};

/** Crew a booking needs when its site has no usual crew size. */
export const SERVICE_CREW: Record<ServiceId, number> = {
  'daily-housekeeping': 1,
  'deep-cleaning': 3,
  'washroom-care': 1,
};

/** The next booking id after the stored ones and this session's. */
export function nextBookingId(maxStored: number, session: NewBooking[]): string {
  const taken = session.map((b) => Number(b.id.replace('bkg-', '')));
  return `bkg-${Math.max(maxStored, ...taken) + 1}`;
}
