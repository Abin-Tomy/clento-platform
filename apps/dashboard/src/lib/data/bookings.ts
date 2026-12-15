import 'server-only';
import { bookings } from '@/mocks/bookings';
import { customers } from '@/mocks/customers';
import { staff } from '@/mocks/staff';
import type { Booking, BookingDay, BookingRow, BookingSummary } from '@/types/booking';
import {
  BOOKING_DAYS,
  BOOKING_SERVICE_LABELS,
  BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
  bookingRef,
  bookingSummary,
  type DayDates,
} from './bookingRules';
import { TODAY } from './today';

/*
 * Bookings page data. Everything is derived from the booking records, so the board columns,
 * the list tabs, the header line and the rail badge always agree. The rules themselves live in
 * bookingRules.ts, so the page applies the same ones to bookings made in this session.
 */

export { BOOKING_DAYS, BOOKING_SERVICE_LABELS, BOOKING_STATUSES, BOOKING_STATUS_LABELS };

/** Fixed calendar offsets: the mock data covers 3 to 5 Dec 2026. */
export const DAY_DATES: DayDates = {
  yesterday: '2026-12-03',
  today: TODAY,
  tomorrow: '2026-12-05',
};

const customerById = new Map(customers.map((c) => [c.id, c]));
const staffById = new Map(staff.map((s) => [s.id, s]));
const dayOfDate = new Map(
  Object.entries(DAY_DATES).map(([day, date]) => [date, day as BookingDay]),
);

function toRow(b: Booking): BookingRow {
  const customer = customerById.get(b.customerId);
  return {
    id: b.id,
    date: b.date,
    ref: bookingRef(b.id),
    customerName: customer?.name ?? 'Unknown customer',
    area: customer?.area ?? '',
    service: b.service,
    serviceLabel: BOOKING_SERVICE_LABELS[b.service],
    day: dayOfDate.get(b.date) ?? 'today',
    startTime: b.startTime,
    status: b.status,
    staff: b.staffIds.map((id) => ({ id, name: staffById.get(id)?.name ?? 'Unknown' })),
    amount: b.amount,
    urgent: b.urgent ?? false,
    checkIn: b.checkIn ?? null,
    startedAt: b.startedAt ?? null,
    doneAt: b.doneAt ?? null,
    rating: b.rating ?? null,
  };
}

const allRows: BookingRow[] = bookings.filter((b) => dayOfDate.has(b.date)).map(toRow);

/**
 * Today's header figures. runningLate: in progress but the crew is not on site yet.
 * open (the rail badge): today's bookings that still need action, i.e. not completed.
 */
export async function getBookingSummary(): Promise<BookingSummary> {
  return bookingSummary(bookings.filter((b) => b.date === TODAY).map(toRow));
}

/**
 * Everything the Bookings page filters in the browser: every row on the three days it covers
 * and which date each day is. Bookings made in this session are merged in there.
 */
export async function getBookingsData(): Promise<{ rows: BookingRow[]; dayDates: DayDates }> {
  return { rows: allRows, dayDates: DAY_DATES };
}

/** The highest stored booking number, so new bookings continue the sequence. */
export function maxBookingNumber(): number {
  return Math.max(...bookings.map((b) => Number(b.id.replace('bkg-', ''))));
}
