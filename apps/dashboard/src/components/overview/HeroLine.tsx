'use client';

import { LiveToPack } from '@/components/session/LiveToPack';
import { useSessionCounts } from '@/components/session/SessionProvider';
import { countWord, formatNumber, formatTime } from '@/lib/format';

export interface HeroLineProps {
  bookingsToday: number;
  ordersToPack: number;
  unassigned: { count: number; latestStart: string | null };
}

/**
 * The hero's sentence. Bookings made for today in this session count in (they need staff), and
 * orders created or packed here move the to-pack count.
 */
export function HeroLine({ bookingsToday, ordersToPack, unassigned: stored }: HeroLineProps) {
  const session = useSessionCounts();
  const count = stored.count + session.bookingsToday;
  const latestStart =
    [stored.latestStart, session.latestStartToday]
      .filter((t): t is string => t !== null)
      .sort()
      .at(-1) ?? null;
  const staffLine =
    count === 0
      ? 'Every booking has staff assigned.'
      : `${countWord(count)} ${count === 1 ? 'booking still needs' : 'bookings still need'} staff${
          latestStart ? ` before ${formatTime(latestStart)}` : ''
        }.`;

  return (
    <p className="mt-[7px] text-[13px] leading-5 text-muted">
      {formatNumber(bookingsToday + session.bookingsToday)} bookings today and{' '}
      <LiveToPack scope="today" base={ordersToPack} /> orders to pack. {staffLine}
    </p>
  );
}
