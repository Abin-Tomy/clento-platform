import { formatTime } from '@/lib/format';
import type { ChipVariant } from '@/components/ui/Chip';
import type { BookingDay, BookingRow, BookingStatus } from '@/types/booking';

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

/* Same chip language as 07-orders: dark for what needs action, accent for done. */
export const STATUS_CHIP: Record<BookingStatus, { variant: ChipVariant; label: string }> = {
  new: { variant: 'dark', label: 'New' },
  assigned: { variant: 'neutral', label: 'Assigned' },
  'in-progress': { variant: 'neutral', label: 'In progress' },
  completed: { variant: 'accent', label: 'Completed' },
};
