import type { Metadata } from 'next';
import { CalendarCheck, Drop, Sparkle, Tray, UsersThree } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { AnalyticsCard } from '@/components/overview/AnalyticsCard';
import { FigureLink } from '@/components/overview/FigureLink';
import { OVERVIEW_FRAME } from '@/components/overview/frame';
import { HeroCard } from '@/components/overview/HeroCard';
import { LowStockCard } from '@/components/overview/LowStockCard';
import { QuickStatLink } from '@/components/overview/QuickStatLink';
import { StaffOnDutyCard } from '@/components/overview/StaffOnDutyCard';
import { LiveCount } from '@/components/session/LiveCount';
import { StatCard } from '@/components/ui/StatCard';
import { getPageMeta } from '@/config/pages';
import { getOverviewData, getRevenueSeries } from '@/lib/data/overview';
import { formatINR, formatNumber, formatPercent } from '@/lib/format';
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

const compact = (rupees: number) => formatINR(rupees, { compact: true });
/** "Services ₹15.5L": label and amount never split across lines. */
const part = (label: string, rupees: number) => `${label}\u00a0${compact(rupees)}`;
const plural = (n: number, one: string, many: string) =>
  `${formatNumber(n)} ${n === 1 ? one : many}`;

/*
 * Layout from 03-overview (1440 wide, open rail): a 690/406 two-column grid with 22px gaps;
 * the columns stack when the content area is narrower than 1000px (container query).
 * Step 19: the right column opens with the business figures (money in one row, customers and
 * contracts in the next), then today's operations in one row. The left column, and so the
 * chart's height, is unchanged.
 */
export default async function OverviewPage() {
  const [data, monthly] = await Promise.all([
    getOverviewData('weekly'),
    getRevenueSeries('monthly'),
  ]);
  const { revenue, unpaid, customers, contracts } = data.business;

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
        OVERVIEW_FRAME (components/overview/frame.ts) sets the gaps, the hero height and the chart's plot height
        (--plot-h), which follows the viewport height. Up to 840px tall the gaps, hero and tiles
        tighten so the page fits one screen down to about 730px; below that the plot keeps its
        floor and the main region scrolls instead. Side by side, both columns end on the same
        line: the chart card and the low stock card take up any difference.
        pb-[18px]: the page's bottom gap when it scrolls (it falls in the body's own when it fits).
      */}
      <div className={OVERVIEW_FRAME}>
        <div className="grid gap-[var(--ov-gap)] @min-[1000px]:grid-cols-[minmax(0,690fr)_minmax(0,406fr)]">
          <div className="flex min-w-0 flex-col gap-[var(--ov-gap)]">
            <HeroCard
              firstName={data.adminFirstName}
              bookingsToday={data.bookingsToday}
              ordersToPack={data.ordersToPack}
              unassigned={data.unassigned}
            />
            <ul
              aria-label="Bookings by service"
              className="grid gap-[14px] @min-[560px]:grid-cols-3 phone:grid-cols-3 phone:gap-2"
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
            <AnalyticsCard className="flex-1" weekly={data.revenue} monthly={monthly} />
          </div>

          <div className="flex min-w-0 flex-col gap-[var(--ov-gap)]">
            {/* Two per row; four in a row when the columns stack and the content is wide enough. */}
            <section
              aria-label="Business at a glance"
              className="grid grid-cols-2 gap-[14px] @min-[700px]:@max-[999px]:grid-cols-4"
            >
              <FigureLink
                href="/finance"
                label={`Revenue, ${revenue.windowLabel}`}
                value={compact(revenue.total)}
                delta={{
                  text: formatPercent(revenue.delta, { signed: true }),
                  trend: revenue.delta < 0 ? 'down' : 'up',
                }}
                footnote={`${part('Services', revenue.services)} · ${part('Products', revenue.products)}`}
              />
              <FigureLink
                href="/finance"
                label="Pending payments"
                value={compact(unpaid.total)}
                note={plural(unpaid.invoices, 'invoice', 'invoices')}
                footnote={`${plural(unpaid.overdueCustomers, 'customer', 'customers')} overdue`}
              />
              <FigureLink
                href="/customers"
                label="Total customers"
                value={<LiveCount base={customers.total} add="customers" />}
                footnote={
                  <>
                    <LiveCount base={customers.newThisMonth} add="customers" /> new this month
                  </>
                }
              />
              <FigureLink
                href="/contracts"
                label="Active contracts"
                value={formatNumber(contracts.active)}
                note={`${formatNumber(contracts.renewing)} renewing in 30 days`}
                footnote={`${compact(contracts.monthlyValue)} a month`}
              />
            </section>
            <nav aria-label="Today at a glance" className="grid grid-cols-2 gap-[14px]">
              <QuickStatLink
                href="/orders"
                icon={Tray}
                label="Orders today"
                value={<LiveCount base={data.ordersToday} add="ordersToday" />}
                compact
              />
              <QuickStatLink
                href="/bookings"
                icon={CalendarCheck}
                label="Bookings today"
                value={<LiveCount base={data.bookingsToday} add="bookingsToday" />}
                compact
              />
            </nav>
            <StaffOnDutyCard staff={data.staffOnDuty} />
            <LowStockCard className="flex-1" />
          </div>
        </div>
      </div>
    </PageFrame>
  );
}
