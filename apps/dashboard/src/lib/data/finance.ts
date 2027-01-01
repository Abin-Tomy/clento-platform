import 'server-only';
import { bookings } from '@/mocks/bookings';
import { customers } from '@/mocks/customers';
import { financeAssumptions, financeDeltas } from '@/mocks/finance';
import { orders } from '@/mocks/orders';
import { products } from '@/mocks/products';
import type { FinanceData, FinanceMonth, FinanceYear, Invoice } from '@/types/finance';
import type { PaymentMethod } from '@/types/order';
import { formatDate } from '@/lib/format';
import { daysBetween } from '@/lib/dates';
import { byIssued, invoiceNumber } from './invoiceRules';
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from './orderRules';
import { addMinutes, orderTotal } from './orders';
import { getDailyRevenue, getMonthlyRevenue } from './revenue';
import { getStaff } from './staff';
import { TODAY, shiftDays } from './today';

/*
 * Finance (17). Everything is derived here:
 *   revenue        the revenue builder's last 30 days (services = bookings, products = orders)
 *   stock          cost of goods sold: product cost times quantity of the order lines dated in
 *                  the window
 *   wages          headcount (getStaff) times the monthly wage per role (mocks/finance.ts)
 *   vehicles, other  fixed monthly amounts (mocks/finance.ts)
 *   invoices       one per order, numbered and dated as on the order and Customers timeline;
 *                  due invoiceTermsDays after sending; status is the order's payment
 *   unpaid         pending plus overdue invoices; overdue customers are those with at least one
 *                  overdue invoice (the Customers screen's Overdue tab, same rule)
 *   methods        each order's and booking record's payment method, weighted by revenue, over
 *                  the window's records
 */

const WINDOW_DAYS = 30;
/*
 * Every window figure (Revenue, Expenses, P&L, payment methods, the last bar) covers the 30 days
 * ending today, 5 Nov to 4 Dec 2026: the revenue builder's 30-day total. It is not a calendar
 * month, so the screen calls it "last 30 days". Bars before it are calendar months.
 */
const WINDOW_LABEL = 'last 30 days';
/** Axis label of the window bar; its tooltip names the end date. */
const WINDOW_BAR_LABEL = '30 days';

/** Bookings count here too, and a service paid in cash is not a delivery. */
const METHOD_LABELS: Record<PaymentMethod, string> = {
  ...PAYMENT_METHOD_LABELS,
  cod: 'Cash and COD',
};

const productById = new Map(products.map((p) => [p.id, p]));
const customerById = new Map(customers.map((c) => [c.id, c]));

/** Every invoice, newest first. */
const invoices: Invoice[] = orders
  .map((o) => {
    const sent = addMinutes(o.date, o.time, 1);
    return {
      number: invoiceNumber(o.id),
      orderId: o.id,
      customerId: o.customerId,
      customerName: customerById.get(o.customerId)?.name ?? 'Unknown customer',
      amount: orderTotal(o),
      issuedDate: sent.date,
      issuedTime: sent.time,
      dueDate: shiftDays(sent.date, financeAssumptions.invoiceTermsDays),
      status: o.payment,
    };
  })
  .sort(byIssued);

/** Every invoice, newest first, and how many days a customer has to pay. */
export async function getInvoicesData(): Promise<{ invoices: Invoice[]; termsDays: number }> {
  return { invoices, termsDays: financeAssumptions.invoiceTermsDays };
}

/** Whole percentages that add up to 100 (largest remainder). */
function percentages(values: number[]): number[] {
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const exact = values.map((v) => (v / total) * 100);
  const out = exact.map(Math.floor);
  const order = exact.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; k < 100 - out.reduce((a, b) => a + b, 0); k++) out[order[k][1]] += 1;
  return out;
}

export async function getFinanceData(): Promise<FinanceData> {
  const days = (await getDailyRevenue()).slice(-WINDOW_DAYS);
  const start = days[0].date;
  const end = days[days.length - 1].date;
  const services = days.reduce((s, d) => s + d.bookingsRevenue, 0);
  const productsRevenue = days.reduce((s, d) => s + d.ordersRevenue, 0);
  const revenue = services + productsRevenue;

  const inWindow = <T extends { date: string }>(r: T) => r.date >= start && r.date <= end;
  const windowOrders = orders.filter(inWindow);
  const stock = windowOrders.reduce(
    (sum, o) =>
      sum + o.items.reduce((s, i) => s + (productById.get(i.productId)?.cost ?? 0) * i.quantity, 0),
    0,
  );
  const people = await getStaff();
  const wages = people.reduce((sum, p) => {
    const wage = financeAssumptions.monthlyWageByRole[p.role];
    if (wage === undefined) throw new Error(`No wage assumption for role ${p.role}`);
    return sum + wage;
  }, 0);
  const { vehiclesAndFuel: vehicles, other } = financeAssumptions;
  const expenses = wages + stock + vehicles + other;
  const net = revenue - expenses;

  const unpaidInvoices = invoices.filter((i) => i.status !== 'paid');
  const oldest = unpaidInvoices.reduce(
    (min, i) => (i.issuedDate < min ? i.issuedDate : min),
    TODAY,
  );

  // TODO(seed): months before the daily figures are the analytics mock's monthly literals
  // (through the revenue builder). The last bar is the 30-day window, as the Revenue card.
  const monthly = (await getMonthlyRevenue()).map((m): FinanceMonth => ({
    key: m.month,
    label: formatDate(`${m.month}-01`, 'month'),
    title: formatDate(`${m.month}-01`, 'monthYear'),
    revenue: m.revenue,
  }));
  const thisYear = TODAY.slice(0, 4);
  // Months the 30-day window reaches into are left out: its bar already counts those days.
  const soFar = monthly.filter((m) => m.key.startsWith(thisYear) && m.key < start.slice(0, 7));
  const years: FinanceYear[] = [
    {
      id: thisYear,
      label: 'This year',
      note: `${soFar[0].label} to ${soFar.at(-1)?.label}, then the last 30 days`,
      months: [
        ...soFar,
        {
          key: 'window',
          label: WINDOW_BAR_LABEL,
          title: `Last 30 days, to ${formatDate(end, 'day')}`,
          revenue,
        },
      ],
    },
    // Earlier years with a figure for every month.
    ...[...new Set(monthly.map((m) => m.key.slice(0, 4)))]
      .filter((y) => y < thisYear && monthly.filter((m) => m.key.startsWith(y)).length === 12)
      .sort()
      .reverse()
      .map((y) => ({
        id: y,
        label: y,
        note: `Jan to Dec ${y}`,
        months: monthly.filter((m) => m.key.startsWith(y)),
      })),
  ];

  const byMethod = Object.fromEntries(PAYMENT_METHODS.map((m) => [m, 0])) as Record<
    PaymentMethod,
    number
  >;
  for (const o of windowOrders) byMethod[o.method] += orderTotal(o);
  for (const b of bookings.filter(inWindow)) if (b.method) byMethod[b.method] += b.amount;
  const shares = percentages(PAYMENT_METHODS.map((m) => byMethod[m]));

  return {
    window: { start, end, label: WINDOW_LABEL },
    revenue: { total: revenue, services, products: productsRevenue, delta: financeDeltas.revenue },
    expenses: { total: expenses, wages, stock, delta: financeDeltas.expenses },
    net: { amount: net, margin: revenue ? net / revenue : 0, delta: financeDeltas.netProfit },
    unpaid: {
      total: unpaidInvoices.reduce((s, i) => s + i.amount, 0),
      count: unpaidInvoices.length,
      overdueCount: unpaidInvoices.filter((i) => i.status === 'overdue').length,
      overdueCustomers: new Set(
        unpaidInvoices.filter((i) => i.status === 'overdue').map((i) => i.customerId),
      ).size,
      oldestDays: unpaidInvoices.length ? daysBetween(oldest, TODAY) : 0,
    },
    years,
    pnl: [
      { key: 'revenue', label: 'Revenue', amount: revenue },
      { key: 'wages', label: 'Staff wages', amount: wages },
      { key: 'stock', label: 'Stock and supplies', amount: stock },
      { key: 'vehicles', label: 'Vehicles and fuel', amount: vehicles },
      { key: 'other', label: 'Other', amount: other },
    ],
    invoices: invoices.slice(0, 5),
    termsDays: financeAssumptions.invoiceTermsDays,
    methods: PAYMENT_METHODS.map((m, i) => ({
      method: m,
      label: METHOD_LABELS[m],
      amount: byMethod[m],
      percent: shares[i],
    })),
  };
}
