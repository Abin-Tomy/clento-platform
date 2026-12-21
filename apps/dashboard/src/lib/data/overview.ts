import 'server-only';
import { bookingCounts, bookings } from '@/mocks/bookings';
import { orders } from '@/mocks/orders';
import { products } from '@/mocks/products';
import type { RevenueRange, RevenueSeries } from '@/types/analytics';
import type { BookingCount, ServiceId } from '@/types/booking';
import type { OverviewBusiness, OverviewData, ServiceSummary } from '@/types/overview';
import { getAccount } from './account';
import { getContractSummary } from './contracts';
import { getCustomerSummary } from './customers';
import { getFinanceData } from './finance';
import { getDailyRevenue, getMonthlyRevenue } from './revenue';
import { getStaff } from './staff';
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

const todays = <T extends { date: string }>(rows: T[]) => rows.filter((r) => r.date === TODAY);

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/**
 * weekly: the last 30 days, one point a day, plotting trailing 7-day revenue against the same
 * measure 30 days earlier. monthly: the last 12 full months against the year before. Revenue
 * comes from src/lib/data/revenue.ts; this only arranges it for the chart.
 */
export async function getRevenueSeries(range: RevenueRange): Promise<RevenueSeries> {
  if (range === 'weekly') {
    const days = await getDailyRevenue();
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
  const months = await getMonthlyRevenue();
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

/**
 * Money, customers and contracts, from the same functions the Finance, Customers and Contracts
 * screens use, so no figure here is computed twice.
 */
async function getBusiness(): Promise<OverviewBusiness> {
  const [finance, customerSummary, contracts] = await Promise.all([
    getFinanceData(),
    getCustomerSummary(),
    getContractSummary(),
  ]);
  return {
    revenue: {
      total: finance.revenue.total,
      services: finance.revenue.services,
      products: finance.revenue.products,
      delta: finance.revenue.delta,
      windowLabel: finance.window.label,
    },
    unpaid: {
      total: finance.unpaid.total,
      invoices: finance.unpaid.count,
      overdueCustomers: finance.unpaid.overdueCustomers,
    },
    customers: { total: customerSummary.total, newThisMonth: customerSummary.newThisMonth },
    contracts: {
      active: contracts.counts.active,
      renewing: contracts.counts.renewing,
      monthlyValue: contracts.monthlyRecurring,
    },
  };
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

  const lowStock = products
    .filter((p) => p.stock < p.reorderLevel)
    .sort((a, b) => a.stock / a.reorderLevel - b.stock / b.reorderLevel)
    .map(({ id, name, stock, reorderLevel }) => ({ id, name, stock, reorderLevel }));

  return {
    today: TODAY,
    // The signed-in admin (GET /v1/admin/me), or the mock Super admin in mock mode.
    adminFirstName: (await getAccount()).user.name.split(' ')[0],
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
    business: await getBusiness(),
    services,
    // The Staff page's On duty tab: same list, same rule.
    staffOnDuty: (await getStaff())
      .filter((s) => s.status === 'on-duty')
      .map(({ id, name, shortName }) => ({ id, name, shortName })),
    lowStock,
    revenue: await getRevenueSeries(range),
  };
}
