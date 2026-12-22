import { LineChart, type LineChartProps } from '@/components/charts/LineChart';
import { niceTicks } from '@/components/charts/scale';
import { Card } from '@/components/ui/Card';
import { Tabs } from '@/components/ui/Tabs';
import { cn } from '@/lib/cn';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import type { RevenueSeries } from '@/types/analytics';

const axisLabel = (value: number) => (value === 0 ? '0' : formatINR(value, { compact: true }));
const range = (values: number[]) =>
  `${axisLabel(Math.min(...values))} to ${axisLabel(Math.max(...values))}`;

/** Builds chart props from a revenue series. Weekly labels every 4th day; monthly labels every month. */
function chartProps(series: RevenueSeries): LineChartProps {
  const weekly = series.range === 'weekly';
  const { points } = series;
  const plotted = points.map((p) => p.plotted);
  const previous = points.map((p) => p.previous);
  const orders = points.map((p) => p.orders);
  const yTicks = niceTicks(Math.max(...plotted, ...previous)).map((value) => ({
    value,
    label: axisLabel(value),
  }));
  const secondaryMax = niceTicks(Math.max(...orders), 1, 2)[1];
  const fmtKey = (key: string) => (weekly ? formatDate(key, 'full') : formatDate(key, 'monthYear'));
  const first = fmtKey(points[0].key);
  const last = fmtKey(points[points.length - 1].key);

  const measure = weekly ? '7-day revenue' : 'Monthly revenue';
  const earlier = weekly ? '30 days earlier' : 'a year earlier';

  return {
    points: points.map((p, i) => ({
      key: p.key,
      xLabel: weekly
        ? i % 4 === 0
          ? formatDate(p.key, 'day')
          : undefined
        : formatDate(p.key, 'month'),
      primary: p.plotted,
      comparison: p.previous,
      secondary: p.orders,
      tooltip: {
        title: fmtKey(p.key),
        primary: `${formatINR(p.revenue)} revenue`,
        secondary: `${formatNumber(p.orders)} orders`,
      },
    })),
    yTicks,
    secondaryMax,
    summary: `${measure}, ${first} to ${last}: ${range(plotted)}, against ${range(previous)} ${earlier}. Orders per ${weekly ? 'day' : 'month'}: ${formatNumber(Math.min(...orders))} to ${formatNumber(Math.max(...orders))}.`,
    exploreLabel: `${weekly ? 'Daily' : 'Monthly'} revenue and orders. Use the arrow keys to move between ${weekly ? 'days' : 'months'}.`,
    table: {
      caption: `Revenue and orders, ${first} to ${last}`,
      head: [
        weekly ? 'Date' : 'Month',
        'Revenue',
        'Orders',
        ...(weekly
          ? ['7-day revenue', '7-day revenue, 30 days earlier']
          : ['Revenue a year earlier']),
      ],
      rows: points.map((p) => [
        fmtKey(p.key),
        formatINR(p.revenue),
        formatNumber(p.orders),
        ...(weekly ? [formatINR(p.plotted)] : []),
        formatINR(p.previous),
      ]),
    },
  };
}

/**
 * Both ranges are fetched and rendered on the server; the Tabs only switch which panel shows,
 * so the client holds nothing but the selected tab.
 */
export function AnalyticsCard({
  weekly,
  monthly,
  className,
}: {
  weekly: RevenueSeries;
  monthly: RevenueSeries;
  className?: string;
}) {
  return (
    <Card
      as="section"
      aria-labelledby="analytics-title"
      className={cn('px-[25px] pt-[19px] pb-[14px] phone:px-4', className)}
    >
      <Tabs
        aria-label="Analytics range"
        variant="segmented"
        leading={
          <h2
            id="analytics-title"
            className="text-[16px] leading-tight font-bold tracking-[-0.01em]"
          >
            Analytics
          </h2>
        }
        panelClassName="mt-[25px]"
        items={[
          { id: 'weekly', label: 'Weekly', panel: <LineChart {...chartProps(weekly)} /> },
          { id: 'monthly', label: 'Monthly', panel: <LineChart {...chartProps(monthly)} /> },
        ]}
      />
    </Card>
  );
}
