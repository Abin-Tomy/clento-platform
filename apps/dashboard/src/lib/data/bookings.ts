import 'server-only';
import { bookings } from '@/mocks/bookings';
import { customers } from '@/mocks/customers';
import { staff } from '@/mocks/staff';
import { paginate, pageSlice } from '@/lib/list';
import type {
  Booking,
  BookingBoard,
  BookingDay,
  BookingFilter,
  BookingList,
  BookingListQuery,
  BookingRow,
  BookingStatus,
  BookingStatusCounts,
  BookingSummary,
  ServiceId,
} from '@/types/booking';
import { TODAY } from './today';

/*
 * Bookings page data. Everything is derived from the booking records, so the board columns,
 * the list tabs, the header line and the rail badge always agree.
 */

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

export const BOOKING_DAYS: readonly BookingDay[] = ['yesterday', 'today', 'tomorrow'];

/** Fixed calendar offsets: the mock data covers 3 to 5 Dec 2026. */
const DAY_DATES: Record<BookingDay, string> = {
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
    ref: `#BK-${b.id.replace('bkg-', '')}`,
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
function filtered({ day, service, q }: BookingFilter): BookingRow[] {
  const date = DAY_DATES[day];
  return bookings
    .filter((b) => b.date === date && (service === null || b.service === service))
    .map(toRow)
    .filter((row) => matches(row, q))
    .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.id.localeCompare(b.id));
}

function countByStatus(rows: BookingRow[]): BookingStatusCounts {
  const counts = { new: 0, assigned: 0, 'in-progress': 0, completed: 0 };
  for (const row of rows) counts[row.status] += 1;
  return counts;
}

/** Board view: every matching booking, one column per status. Urgent new bookings first. */
export async function getBookingBoard(filter: BookingFilter): Promise<BookingBoard> {
  const rows = filtered(filter);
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
export async function getBookingList(query: BookingListQuery): Promise<BookingList> {
  const rows = filtered(query);
  const counts = countByStatus(rows);
  const inStatus = query.status === null ? rows : rows.filter((r) => r.status === query.status);
  const info = paginate(inStatus.length, query.page, query.pageSize);
  return { rows: pageSlice(inStatus, info), info, counts, countAll: rows.length };
}

/**
 * Today's header figures. runningLate: in progress but the crew is not on site yet.
 * open (the rail badge): today's bookings that still need action, i.e. not completed.
 */
export async function getBookingSummary(): Promise<BookingSummary> {
  const today = bookings.filter((b) => b.date === TODAY);
  const counts = countByStatus(today.map(toRow));
  return {
    today: today.length,
    needStaff: counts.new,
    runningLate: today.filter((b) => b.status === 'in-progress' && b.checkIn === 'on-the-way')
      .length,
    open: counts.new + counts.assigned + counts['in-progress'],
  };
}
