import 'server-only';
import { dailyStats, monthlyStats } from '@/mocks/analytics';
import { bookingCounts, bookings } from '@/mocks/bookings';
import { orders } from '@/mocks/orders';
import type { DailyRevenue, MonthlyRevenue } from '@/types/analytics';
import { getOrderSummary } from './orders';
import { recordRevenue } from './recordRevenue';
import { TODAY } from './today';

/*
 * The one place revenue is built. Overview uses it; Analytics and Finance will too. No page or
 * component adds revenue up on its own.
 *
 * revenue(day) = bookingsRevenue(day) + ordersRevenue(day)
 * Records are added up by recordRevenue (./recordRevenue), the rule Customers uses too.
 *   bookingsRevenue: the day's booking records if there are any; else the day's per-service
 *     booking counts times the service averages, to the nearest ₹50; else the mock's literal.
 *   ordersRevenue: the day's order records from the first recorded day on; before that, the day's
 *     order count times the 30-day average order value (Orders page), to the nearest ₹50.
 * Months before the daily figures follow the same rule with the month's literal and count.
 */

/** Rupees per booking, by service, applied to days that have counts but no records. */
const SERVICE_AVERAGE = { dailyHousekeeping: 570, deepCleaning: 2907, washroomCare: 738 };

const toNearest50 = (n: number) => Math.round(n / 50) * 50;

const firstOrderDate = orders.reduce((min, o) => (o.date < min ? o.date : min), TODAY);

function groupByDate<T extends { date: string }>(rows: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const row of rows) map.set(row.date, [...(map.get(row.date) ?? []), row]);
  return map;
}
const bookingsByDate = groupByDate(bookings);
const ordersByDate = groupByDate(orders);
const countsByDate = new Map(bookingCounts.map((c) => [c.date, c]));

function buildDay(date: string, literal: number, literalOrders: number, aov: number): DailyRevenue {
  const records = bookingsByDate.get(date);
  const counts = countsByDate.get(date);
  let bookingsRevenue: number;
  let bookingsSource: DailyRevenue['bookingsSource'];
  if (records?.length) {
    bookingsRevenue = recordRevenue({ bookings: records }).bookingsRevenue;
    bookingsSource = 'records';
  } else if (counts) {
    bookingsRevenue = toNearest50(
      counts.dailyHousekeeping * SERVICE_AVERAGE.dailyHousekeeping +
        counts.deepCleaning * SERVICE_AVERAGE.deepCleaning +
        counts.washroomCare * SERVICE_AVERAGE.washroomCare,
    );
    bookingsSource = 'counts';
  } else {
    bookingsRevenue = literal;
    bookingsSource = 'literal';
  }

  const recorded = date >= firstOrderDate;
  const dayOrders = ordersByDate.get(date) ?? [];
  const count = recorded ? dayOrders.length : literalOrders;
  const ordersRevenue = recorded
    ? recordRevenue({ orders: dayOrders }).ordersRevenue
    : toNearest50(count * aov);

  return {
    date,
    bookingsRevenue,
    ordersRevenue,
    revenue: bookingsRevenue + ordersRevenue,
    orders: count,
    bookingsSource,
    ordersSource: recorded ? 'records' : 'estimate',
  };
}

/** Every day from the first daily figure to today, in order. Dates are consecutive. */
export async function getDailyRevenue(): Promise<DailyRevenue[]> {
  const { avgOrderValue } = await getOrderSummary();
  return [
    ...dailyStats.map((d) => buildDay(d.date, d.bookingsRevenue, d.orders, avgOrderValue)),
    // Today has no literal: its figures come from today's records only.
    buildDay(TODAY, 0, 0, avgOrderValue),
  ];
}

/** Every complete month, in order: the literal months, then months summed from the days. */
export async function getMonthlyRevenue(): Promise<MonthlyRevenue[]> {
  const { avgOrderValue } = await getOrderSummary();
  const literal = monthlyStats.map((m) => {
    const ordersRevenue = toNearest50(m.orders * avgOrderValue);
    return {
      month: m.month,
      bookingsRevenue: m.bookingsRevenue,
      ordersRevenue,
      revenue: m.bookingsRevenue + ordersRevenue,
      orders: m.orders,
    };
  });

  const fromDaily = new Map<string, MonthlyRevenue>();
  for (const d of await getDailyRevenue()) {
    const month = d.date.slice(0, 7);
    const m = fromDaily.get(month) ?? {
      month,
      bookingsRevenue: 0,
      ordersRevenue: 0,
      revenue: 0,
      orders: 0,
    };
    m.bookingsRevenue += d.bookingsRevenue;
    m.ordersRevenue += d.ordersRevenue;
    m.revenue += d.revenue;
    m.orders += d.orders;
    fromDaily.set(month, m);
  }
  // The current month is incomplete, so the series stops at the last full month.
  fromDaily.delete(TODAY.slice(0, 7));
  return [...literal, ...fromDaily.values()];
}
