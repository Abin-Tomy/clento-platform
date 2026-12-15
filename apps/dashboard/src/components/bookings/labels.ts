import { formatTime } from '@/lib/format';
import type { BookingDay, BookingRow } from '@/types/booking';

export const DAY_LABELS: Record<BookingDay, string> = {
  yesterday: 'Yesterday',
  today: 'Today',
  tomorrow: 'Tomorrow',
};

/** A time that never wraps between the digits and am/pm. */
const time = (hhmm: string) => formatTime(hhmm).replace(' ', ' ');

/** "Today 10:00 am", "Started 8:00 am" or "Done 7:45 am", as on the 05-bookings cards. */
export function bookingTimeLabel(row: BookingRow): string {
  if (row.status === 'completed' && row.doneAt) return `Done ${time(row.doneAt)}`;
  if (row.status === 'in-progress') return `Started ${time(row.startedAt ?? row.startTime)}`;
  return `${DAY_LABELS[row.day]} ${time(row.startTime)}`;
}

/** Staff check-in chip text for bookings in progress. */
export const CHECK_IN_LABELS = { 'on-site': 'On site', 'on-the-way': 'On the way' } as const;
