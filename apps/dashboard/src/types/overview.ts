import type { ServiceId } from './booking';
import type { RevenueSeries } from './analytics';

export interface ServiceSummary {
  service: ServiceId;
  label: string;
  /** Bookings this month to date. */
  bookings: number;
  /** Bookings over the same days last month. */
  previousBookings: number;
}

export interface StaffOnDuty {
  id: string;
  name: string;
  shortName: string;
}

export interface OverviewData {
  /** ISO date the figures are for. */
  today: string;
  adminFirstName: string;
  bookingsToday: number;
  ordersToday: number;
  ordersToPack: number;
  /** Today's bookings with no staff yet, and the latest start time among them (HH:MM). */
  unassigned: { count: number; latestStart: string | null };
  /**
   * Money, customers and contracts. Each block is read from the data function behind its own
   * screen (Finance, Customers, Contracts), so the figures always agree with it.
   */
  business: OverviewBusiness;
  services: ServiceSummary[];
  staffOnDuty: StaffOnDuty[];
  lowStock: { id: string; name: string; stock: number; reorderLevel: number }[];
  revenue: RevenueSeries;
}

export interface OverviewBusiness {
  /** Finance's Revenue KPI: the 30-day window, split as on Finance. */
  revenue: {
    total: number;
    services: number;
    products: number;
    delta: number;
    /** "last 30 days". */
    windowLabel: string;
  };
  /** Finance's Unpaid invoices KPI. */
  unpaid: { total: number; invoices: number; overdueCustomers: number };
  /** The Customers screen's All count, and joins this calendar month. */
  customers: { total: number; newThisMonth: number };
  /** The Contracts screen's figures. */
  contracts: { active: number; renewing: number; monthlyValue: number };
}
