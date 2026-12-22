'use client';

import { LiveToPack } from '@/components/session/LiveToPack';
import { useNeedStaff, useSessionCounts } from '@/components/session/SessionProvider';
import { countWord, formatNumber, formatTime } from '@/lib/format';

export interface HeroLineProps {
  bookingsToday: number;
  ordersToPack: number;
  /** Today's stored bookings without staff. */
  unassigned: { id: string; startTime: string }[];
}

/**
 * The hero's sentence. Bookings made for today in this session count in, giving one staff takes
 * it off the bookings that need them, and orders created or packed here move the to-pack count.
 */
export function HeroLine({ bookingsToday, ordersToPack, unassigned: stored }: HeroLineProps) {
  const session = useSessionCounts();
  const waiting = useNeedStaff(stored);
  const count = waiting.length;
  const staffLine =
    count === 0
      ? 'Every booking has staff assigned.'
      : `${countWord(count)} ${count === 1 ? 'booking still needs' : 'bookings still need'} staff before ${formatTime(waiting[count - 1].startTime)}.`;

  return (
    <p className="mt-[7px] text-[13px] leading-5 text-muted">
      {formatNumber(bookingsToday + session.bookingsToday)} bookings today and{' '}
      <LiveToPack scope="today" base={ordersToPack} /> orders to pack. {staffLine}
    </p>
  );
}
