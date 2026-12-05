import 'server-only';
import { currentAdmin } from '@/mocks/admin';
import { dailyStats, monthlyStats } from '@/mocks/analytics';
import { bookingCounts, bookings } from '@/mocks/bookings';
import { customers } from '@/mocks/customers';
import { orders } from '@/mocks/orders';
import { products } from '@/mocks/products';
import { staff } from '@/mocks/staff';
import type { DailyStat, MonthlyStat, RevenueRange, RevenueSeries } from '@/types/analytics';
import type { BookingCount, ServiceId } from '@/types/booking';
import type { Order } from '@/types/order';
import type { OverviewData, ServiceSummary } from '@/types/overview';
import { TODAY } from './today';

/*
 * Every figure on the overview is derived here from the mock records, so totals always equal
 * the sum of their parts. Async so pages already await it the way they will await the API.
 */

const SERVICE_LABELS: Record<ServiceId, string> = {
  'daily-housekeeping': 'Daily housekeeping',
  'deep-cleaning': 'Deep cleaning',
  'washroom-care': 'Washroom care',
};
const COUNT_KEYS: Record<ServiceId, keyof Omit<BookingCount, 'date'>> = {
  'daily-housekeeping': 'dailyHousekeeping',
  'deep-cleaning': 'deepCleaning',
  'washroom-care': 'washroomCare',
};
const SERVICES = Object.keys(SERVICE_LABELS) as ServiceId[];

const priceOf = new Map(products.map((p) => [p.id, p.price]));

export function orderTotal(order: Order): number {
  return order.items.reduce(
    (sum, item) => sum + (priceOf.get(item.productId) ?? 0) * item.quantity,
    0,
  );
}

const todays = <T extends { date: string }>(rows: T[]) => rows.filter((r) => r.date === TODAY);

/** Today's revenue and order count, summed from today's booking and order records. */
function todayStat(): DailyStat {
  const todayOrders = todays(orders);
  const revenue =
    todays(bookings).reduce((sum, b) => sum + b.amount, 0) +
    todayOrders.reduce((sum, o) => sum + orderTotal(o), 0);
  return { date: TODAY, revenue, orders: todayOrders.length };
}

/** Daily series up to and including today. Dates are consecutive. */
function allDays(): DailyStat[] {
  return [...dailyStats, todayStat()];
}

/** Monthly series: literal months, then complete months summed from the daily series. */
function allMonths(): MonthlyStat[] {
  const fromDaily = new Map<string, MonthlyStat>();
  for (const d of dailyStats) {
    const month = d.date.slice(0, 7);
    const m = fromDaily.get(month) ?? { month, revenue: 0, orders: 0 };
    m.revenue += d.revenue;
    m.orders += d.orders;
    fromDaily.set(month, m);
  }
  // The current month is incomplete, so the chart stops at the last full month.
  fromDaily.delete(TODAY.slice(0, 7));
  return [...monthlyStats, ...fromDaily.values()];
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/**
 * weekly: the last 30 days, one point a day, plotting trailing 7-day revenue against the same
 * measure 30 days earlier. monthly: the last 12 full months against the year before.
 */
export async function getRevenueSeries(range: RevenueRange): Promise<RevenueSeries> {
  if (range === 'weekly') {
    const days = allDays();
    const trailing = (i: number) => sum(days.slice(i - 6, i + 1).map((d) => d.revenue));
    const start = days.length - 30;
    const points = days.slice(start).map((d, k) => {
      const i = start + k;
      return {
        key: d.date,
        revenue: d.revenue,
        orders: d.orders,
        plotted: trailing(i),
        previous: trailing(i - 30),
      };
    });
    return { range, points };
  }
  const months = allMonths();
  const start = months.length - 12;
  const points = months.slice(start).map((m, k) => ({
    key: m.month,
    revenue: m.revenue,
    orders: m.orders,
    plotted: m.revenue,
    previous: months[start + k - 12].revenue,
  }));
  return { range, points };
}

/** Bookings per service on the first `days` days of the month starting `monthStart`. */
function serviceCounts(monthStart: string, days: number, includeToday: boolean) {
  const prefix = monthStart.slice(0, 8);
  const counts = Object.fromEntries(SERVICES.map((s) => [s, 0])) as Record<ServiceId, number>;
  for (const row of bookingCounts) {
    if (!row.date.startsWith(prefix) || Number(row.date.slice(8)) > days) continue;
    for (const s of SERVICES) counts[s] += row[COUNT_KEYS[s]];
  }
  if (includeToday) for (const b of todays(bookings)) counts[b.service] += 1;
  return counts;
}

export async function getOverviewData(range: RevenueRange = 'weekly'): Promise<OverviewData> {
  const todayBookings = todays(bookings);
  const todayOrders = todays(orders);
  const unassigned = todayBookings.filter((b) => b.staffIds.length === 0);

  // Month to date, against the same days of last month.
  const dayOfMonth = Number(TODAY.slice(8));
  const current = serviceCounts(TODAY, dayOfMonth, true);
  const previous = serviceCounts('2026-11-01', dayOfMonth, false);
  const services: ServiceSummary[] = SERVICES.map((service) => ({
    service,
    label: SERVICE_LABELS[service],
    bookings: current[service],
    previousBookings: previous[service],
  }));

  // New customers: joined within the 30 days ending today (dates compare as text).
  const days = allDays();
  const windowStart = days[days.length - 30].date;
  const newCustomers = customers.filter(
    (c) => c.joinedOn >= windowStart && c.joinedOn <= TODAY,
  ).length;

  const lowStock = products
    .filter((p) => p.stock < p.reorderLevel)
    .sort((a, b) => a.stock / a.reorderLevel - b.stock / b.reorderLevel)
    .map(({ id, name, stock, reorderLevel }) => ({ id, name, stock, reorderLevel }));

  return {
    today: TODAY,
    adminFirstName: currentAdmin.name.split(' ')[0],
    bookingsToday: todayBookings.length,
    ordersToday: todayOrders.length,
    ordersToPack: todayOrders.filter((o) => o.status === 'to-pack').length,
    unassigned: {
      count: unassigned.length,
      latestStart:
        unassigned
          .map((b) => b.startTime)
          .sort()
          .at(-1) ?? null,
    },
    newCustomers,
    services,
    staffOnDuty: staff
      .filter((s) => s.onDutyToday)
      .map(({ id, name, shortName }) => ({ id, name, shortName })),
    lowStock,
    revenue: await getRevenueSeries(range),
  };
}
