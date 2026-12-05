import type { ChipVariant } from '@/components/ui/Chip';
import { formatDate, formatTime } from '@/lib/format';
import type { OrderRow, OrderStatus, PaymentStatus } from '@/types/order';

/*
 * 07-orders chip language: accent (pale violet) for paid and delivered, dark for overdue,
 * neutral for everything still moving. Status colours (green, red, amber) are not used.
 */
export const PAYMENT_CHIP: Record<PaymentStatus, { variant: ChipVariant; label: string }> = {
  paid: { variant: 'accent', label: 'Paid' },
  pending: { variant: 'neutral', label: 'Pending' },
  overdue: { variant: 'dark', label: 'Overdue' },
};

export const STATUS_CHIP: Record<OrderStatus, { variant: ChipVariant; label: string }> = {
  'to-pack': { variant: 'neutral', label: 'To pack' },
  packed: { variant: 'neutral', label: 'Packed' },
  dispatched: { variant: 'neutral', label: 'Out for delivery' },
  delivered: { variant: 'accent', label: 'Delivered' },
  returned: { variant: 'neutral', label: 'Returned' },
};

/** "Today, 9:12 am", "Yesterday, 6:30 pm", then "2 Dec, 4:10 pm". */
export function formatPlaced({ daysAgo, date, time }: Pick<OrderRow, 'daysAgo' | 'date' | 'time'>) {
  const day = daysAgo === 0 ? 'Today' : daysAgo === 1 ? 'Yesterday' : formatDate(date, 'day');
  return `${day}, ${formatTime(time)}`;
}
