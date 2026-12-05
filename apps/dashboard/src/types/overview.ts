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
  /** Customers who joined in the 30 days up to today. */
  newCustomers: number;
  services: ServiceSummary[];
  staffOnDuty: StaffOnDuty[];
  lowStock: { id: string; name: string; stock: number; reorderLevel: number }[];
  revenue: RevenueSeries;
}
