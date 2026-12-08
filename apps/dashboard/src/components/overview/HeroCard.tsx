import { Button } from '@/components/ui/Button';
import { Illustration } from '@/components/ui/Illustration';
import { LiveToPack } from '@/components/session/LiveToPack';
import { countWord, formatNumber, formatTime } from '@/lib/format';

export interface HeroCardProps {
  firstName: string;
  bookingsToday: number;
  ordersToPack: number;
  unassigned: { count: number; latestStart: string | null };
}

/** 03-overview hero: 218px flat mist card, illustration overflowing it top and bottom. */
export function HeroCard({ firstName, bookingsToday, ordersToPack, unassigned }: HeroCardProps) {
  const staffLine =
    unassigned.count === 0
      ? 'Every booking has staff assigned.'
      : `${countWord(unassigned.count)} ${unassigned.count === 1 ? 'booking still needs' : 'bookings still need'} staff${
          unassigned.latestStart ? ` before ${formatTime(unassigned.latestStart)}` : ''
        }.`;

  return (
    <section
      aria-labelledby="overview-hero-title"
      className="relative h-[218px] rounded-hero bg-mist pt-[38px] pl-[34px]"
    >
      <div className="relative z-10 max-w-[300px]">
        <h2 id="overview-hero-title" className="title text-[36px]">
          Hi {firstName},
        </h2>
        <p className="mt-[7px] text-[13px] leading-5 text-muted">
          {formatNumber(bookingsToday)} bookings today and{' '}
          <LiveToPack scope="today" base={ordersToPack} /> orders to pack. {staffLine}
        </p>
        <Button href="/assign-staff" className="mt-[17px]">
          Assign staff
        </Button>
      </div>
      <Illustration
        name="clean-up"
        height={228}
        className="pointer-events-none absolute -top-1.5 right-2 hidden @min-[560px]:inline-block"
      />
    </section>
  );
}
