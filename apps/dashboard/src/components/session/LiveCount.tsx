'use client';

import { formatNumber } from '@/lib/format';
import { useSessionCounts } from './SessionProvider';

/**
 * A count from the data layer plus the records created in this session: customers added,
 * orders created (placed today) or bookings made for today.
 */
export function LiveCount({
  base,
  add,
}: {
  base: number;
  add: 'customers' | 'ordersToday' | 'bookingsToday';
}) {
  return <>{formatNumber(base + useSessionCounts()[add])}</>;
}
