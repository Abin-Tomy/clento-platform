/*
 * Invoice rules shared by the server data layer and the browser (the invoice list filters its
 * rows here, so drafts and orders from this session show with the stored ones). Pure functions
 * over plain records: no mock imports and no 'server-only'.
 *
 * An invoice written by hand stays a draft: it has no invoice number (the numbering waits on the
 * accountant, decision 6) and counts in no figure until it can be issued.
 */
import { shiftDays } from '@/lib/dates';
import type { Invoice, InvoiceLine, InvoiceTab } from '@/types/finance';
import type { NewOrder } from '@/types/order';

export const INVOICE_TABS: readonly InvoiceTab[] = ['all', 'pending', 'overdue', 'paid', 'draft'];
export const INVOICE_TAB_LABELS: Record<InvoiceTab, string> = {
  all: 'All',
  pending: 'Pending',
  overdue: 'Overdue',
  paid: 'Paid',
  draft: 'Drafts',
};

/** Invoice numbers run alongside order numbers (08: order #1046, INV-20481). */
export const invoiceNumber = (orderId: number) => `INV-${19435 + orderId}`;

/** Newest first. */
export const byIssued = (a: Invoice, b: Invoice) =>
  `${b.issuedDate} ${b.issuedTime}`.localeCompare(`${a.issuedDate} ${a.issuedTime}`) ||
  (b.orderId ?? 0) - (a.orderId ?? 0);

/** The stored invoices with this session's: a draft each, and one for every order created. */
export function mergeInvoices(
  stored: Invoice[],
  drafts: Invoice[],
  orders: NewOrder[],
  termsDays: number,
): Invoice[] {
  if (drafts.length === 0 && orders.length === 0) return stored;
  const fromOrders = orders.map((o): Invoice => ({
    number: invoiceNumber(o.id),
    orderId: o.id,
    customerId: o.customerId,
    customerName: o.customerName,
    amount: o.total,
    issuedDate: o.date,
    issuedTime: o.time,
    dueDate: shiftDays(o.date, termsDays),
    status: o.payment,
  }));
  return [...[...drafts].reverse(), ...[...fromOrders, ...stored].sort(byIssued)];
}

/** Invoice number and customer name, case-insensitive. The number matches with or without INV-. */
export function invoiceMatches(invoice: Invoice, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return [invoice.number, invoice.customerName].some((t) => t.toLowerCase().includes(needle));
}

export const inInvoiceTab = (invoice: Invoice, tab: InvoiceTab) =>
  tab === 'all' || invoice.status === tab;

export function invoiceCounts(invoices: Invoice[]): Record<InvoiceTab, number> {
  return Object.fromEntries(
    INVOICE_TABS.map((tab) => [tab, invoices.filter((i) => inInvoiceTab(i, tab)).length]),
  ) as Record<InvoiceTab, number>;
}

/** Rupees for one line: before GST, its GST, and both. GST is rounded to a whole rupee. */
export function lineAmounts({ quantity, rate, gstRate }: Omit<InvoiceLine, 'description'>) {
  const net = quantity * rate;
  const gst = Math.round((net * gstRate) / 100);
  return { net, gst, total: net + gst };
}

export function invoiceTotals(lines: Omit<InvoiceLine, 'description'>[]) {
  return lines
    .map(lineAmounts)
    .reduce(
      (sum, l) => ({ net: sum.net + l.net, gst: sum.gst + l.gst, total: sum.total + l.total }),
      { net: 0, gst: 0, total: 0 },
    );
}

/** "Draft 1", "Draft 2": how drafts are told apart until they are numbered. */
export function nextDraftNumber(drafts: Invoice[]): string {
  return `Draft ${Math.max(0, ...drafts.map((d) => Number(d.number.replace('Draft ', '')) || 0)) + 1}`;
}
