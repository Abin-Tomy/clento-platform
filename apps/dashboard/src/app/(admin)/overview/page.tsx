import type { Metadata } from 'next';
import {
  CalendarCheck,
  Drop,
  Sparkle,
  Tray,
  UserCircle,
  UsersThree,
} from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { AnalyticsCard } from '@/components/overview/AnalyticsCard';
import { HeroCard } from '@/components/overview/HeroCard';
import { LowStockCard } from '@/components/overview/LowStockCard';
import { QuickStatLink } from '@/components/overview/QuickStatLink';
import { StaffOnDutyCard } from '@/components/overview/StaffOnDutyCard';
import { StatCard } from '@/components/ui/StatCard';
import { getPageMeta } from '@/config/pages';
import { getOverviewData, getRevenueSeries } from '@/lib/data/overview';
import { formatNumber, formatPercent } from '@/lib/format';
import type { ServiceId } from '@/types/booking';

const meta = getPageMeta('/overview');

export const metadata: Metadata = { title: meta.title };

const SERVICE_ICONS = {
  'daily-housekeeping': Sparkle,
  'deep-cleaning': Drop,
  'washroom-care': UsersThree,
};

/** Matches 03-overview: the first tile has a plain footnote, the others show change on last month. */
function serviceFootnote(service: ServiceId, bookings: number, previous: number): string {
  if (service === 'daily-housekeeping') return 'bookings this month';
  return `bookings, ${formatPercent(bookings / previous - 1, { signed: true })}`;
}

/*
 * Layout from 03-overview (1440 wide, open rail): a 690/406 two-column grid with 22px gaps;
 * the columns stack when the content area is narrower than 1000px (container query).
 */
export default async function OverviewPage() {
  const [data, monthly] = await Promise.all([
    getOverviewData('weekly'),
    getRevenueSeries('monthly'),
  ]);

  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          hideTitle
          spacing="tight"
        />
      }
    >
      {/*
        Step 14: one screen, no scrolling. The chart's plot height (--plot-h, 158px in 03) follows
        the viewport height, clamped to 140 to 500px; on short screens (up to 800px tall) the
        gaps tighten to 14px and the plot may go down to 128px, so 1280x720 still fits.
      */}
      <div className="@container [--ov-gap:var(--card-gap)] [--plot-h:clamp(140px,calc(100dvh-587px),500px)] [@media(max-height:800px)]:[--ov-gap:14px] [@media(max-height:800px)]:[--plot-h:clamp(128px,calc(100dvh-567px),500px)]">
        <div className="grid items-start gap-[var(--ov-gap)] @min-[1000px]:grid-cols-[minmax(0,690fr)_minmax(0,406fr)]">
          <div className="flex min-w-0 flex-col gap-[var(--ov-gap)]">
            <HeroCard
              firstName={data.adminFirstName}
              bookingsToday={data.bookingsToday}
              ordersToPack={data.ordersToPack}
              unassigned={data.unassigned}
            />
            <ul
              aria-label="Bookings by service"
              className="grid gap-[14px] @min-[560px]:grid-cols-3"
            >
              {data.services.map((s) => (
                <li key={s.service}>
                  <StatCard
                    shape="tile"
                    variant={s.service === 'deep-cleaning' ? 'dark' : 'light'}
                    label={s.label}
                    value={formatNumber(s.bookings)}
                    icon={SERVICE_ICONS[s.service]}
                    footnote={serviceFootnote(s.service, s.bookings, s.previousBookings)}
                  />
                </li>
              ))}
            </ul>
            <AnalyticsCard weekly={data.revenue} monthly={monthly} />
          </div>

          <div className="flex min-w-0 flex-col gap-[var(--ov-gap)]">
            <nav aria-label="Today at a glance" className="flex flex-col gap-[var(--ov-gap)]">
              <QuickStatLink
                href="/orders"
                icon={Tray}
                label="Orders today"
                value={formatNumber(data.ordersToday)}
              />
              <QuickStatLink
                href="/bookings"
                icon={CalendarCheck}
                label="Bookings today"
                value={formatNumber(data.bookingsToday)}
              />
              <QuickStatLink
                href="/customers"
                icon={UserCircle}
                label="New customers"
                value={formatNumber(data.newCustomers)}
              />
            </nav>
            <StaffOnDutyCard staff={data.staffOnDuty} />
            <LowStockCard />
          </div>
        </div>
      </div>
    </PageFrame>
  );
}
