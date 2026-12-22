import type { PaymentMethod, PaymentStatus } from './order';

/** Cost assumptions kept in mocks/finance.ts until payroll and accounts data exist. */
export interface FinanceAssumptions {
  monthlyWageByRole: Record<string, number>;
  vehiclesAndFuel: number;
  other: number;
  invoiceTermsDays: number;
}

/**
 * draft: written by hand on Create invoice and not issued. It has no invoice number, so it
 * counts in no figure.
 */
export type InvoiceStatus = PaymentStatus | 'draft';

/** One line of a draft invoice. */
export interface InvoiceLine {
  description: string;
  quantity: number;
  /** Rupees per unit, before GST. */
  rate: number;
  /** GST in percent. */
  gstRate: number;
}

/** An invoice: one per order, numbered from the order id (as on the order and Customers). */
export interface Invoice {
  /** "INV-20481", or "Draft 1" for a draft. */
  number: string;
  /** null: a draft written by hand. */
  orderId: number | null;
  customerId: string;
  customerName: string;
  amount: number;
  /** Sent a minute after the order, as ISO date and HH:MM. */
  issuedDate: string;
  issuedTime: string;
  dueDate: string;
  status: InvoiceStatus;
  /** Drafts only: orders carry their own lines. */
  lines?: InvoiceLine[];
  notes?: string;
}

/** The invoice list's tabs. */
export type InvoiceTab = 'all' | InvoiceStatus;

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

/** One choice in the Monthly revenue card. */
export interface FinanceYear {
  id: string;
  /** "This year", "2025". */
  label: string;
  /** Under the card's title, e.g. "January to now". */
  note: string;
  months: FinanceMonth[];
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
  /** Newest first; the first one shows until another is chosen. */
  years: FinanceYear[];
  pnl: FinancePnlRow[];
  /** The latest few, newest first. */
  invoices: Invoice[];
  /** Days a customer has to pay an invoice. */
  termsDays: number;
  methods: Array<{ method: PaymentMethod; label: string; amount: number; percent: number }>;
}
