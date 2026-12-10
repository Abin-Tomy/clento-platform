import type { PaymentMethod, PaymentStatus } from './order';

/** Cost assumptions kept in mocks/finance.ts until payroll and accounts data exist. */
export interface FinanceAssumptions {
  monthlyWageByRole: Record<string, number>;
  vehiclesAndFuel: number;
  other: number;
  invoiceTermsDays: number;
}

/** An invoice: one per order, numbered from the order id (as on the order and Customers). */
export interface Invoice {
  number: string;
  orderId: number;
  customerId: string;
  customerName: string;
  amount: number;
  /** Sent a minute after the order, as ISO date and HH:MM. */
  issuedDate: string;
  issuedTime: string;
  dueDate: string;
  status: PaymentStatus;
}

export interface FinanceMonth {
  key: string;
  /** "Feb", or "30 days" for the last bar (the 30-day window). */
  label: string;
  /** Tooltip title, e.g. "Oct 2026" or "5 Nov to 4 Dec 2026". */
  title: string;
  revenue: number;
}

export interface FinancePnlRow {
  key: 'revenue' | 'wages' | 'stock' | 'vehicles' | 'other';
  label: string;
  /** Positive rupees; costs are shown with a minus sign. */
  amount: number;
}

export interface FinanceData {
  /** The 30-day window as ISO dates, and the word the screen labels it with. */
  window: { start: string; end: string; label: string };
  revenue: { total: number; services: number; products: number; delta: number };
  expenses: { total: number; wages: number; stock: number; delta: number };
  net: { amount: number; margin: number; delta: number };
  unpaid: {
    total: number;
    /** Unpaid invoices: pending plus overdue. */
    count: number;
    overdueCount: number;
    /** Customers with at least one overdue invoice. */
    overdueCustomers: number;
    oldestDays: number;
  };
  months: FinanceMonth[];
  pnl: FinancePnlRow[];
  invoices: Invoice[];
  methods: Array<{ method: PaymentMethod; label: string; amount: number; percent: number }>;
}
