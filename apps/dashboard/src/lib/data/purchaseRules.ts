/*
 * Vendor and purchase order rules shared by the server data layer, the Vendors pages and
 * Inventory's incoming orders. Pure functions: no mock imports and no 'server-only'.
 *
 *   An order is received when its goods receipt is received, wherever that was done: marking the
 *   receipt received and receiving the order are the same thing.
 *   Open orders are the ones still to come: ordered, confirmed or on the way.
 *   A vendor's purchase history is their orders and their receipts, a delivered order and its
 *   receipt being one line.
 */
import { daysBetween } from '@/lib/dates';
import type { GoodsReceipt } from '@/types/receipt';
import type {
  PurchaseHistoryRow,
  PurchaseLine,
  PurchaseOrder,
  PurchaseTab,
  Vendor,
  VendorContract,
  VendorContractStatus,
  VendorDraft,
} from '@/types/vendor';

export const PURCHASE_TABS: readonly PurchaseTab[] = [
  'all',
  'open',
  'in-transit',
  'received',
  'cancelled',
];
export const PURCHASE_TAB_LABELS: Record<PurchaseTab, string> = {
  all: 'All',
  open: 'Open',
  'in-transit': 'In transit',
  received: 'Received',
  cancelled: 'Cancelled',
};

export const PURCHASE_PREFIX = 'PO-';
const numberOf = (id: string) => Number(id.replace(/^\D+/, '')) || 0;

export const isOpenPurchase = (o: Pick<PurchaseOrder, 'status'>) =>
  o.status !== 'received' && o.status !== 'cancelled';

export const inPurchaseTab = (o: PurchaseOrder, tab: PurchaseTab) =>
  tab === 'all' ? true : tab === 'open' ? isOpenPurchase(o) : o.status === tab;

/** Late: it should have come before today and has not. */
export const isLate = (o: PurchaseOrder, today: string) =>
  isOpenPurchase(o) && o.expectedOn < today;

export const purchaseUnits = (lines: PurchaseLine[]) =>
  lines.reduce((sum, l) => sum + l.quantity, 0);
export const purchaseTotal = (lines: PurchaseLine[]) =>
  lines.reduce((sum, l) => sum + l.quantity * l.cost, 0);

/**
 * Units to order of a product below its reorder level: enough to stand at twice the level,
 * rounded up to tens. 0 while there is enough.
 */
export const suggestedUnits = (available: number, reorderLevel: number) =>
  available >= reorderLevel ? 0 : Math.ceil((reorderLevel * 2 - available) / 10) * 10;

/** Order number, vendor, tracking number, carrier, delivery person or a product on it contains the text. */
export function purchaseMatches(
  o: PurchaseOrder,
  q: string,
  vendorName: string,
  nameOf: (id: string) => string | undefined,
): boolean {
  const needle = q.trim().toLowerCase();
  return (
    !needle ||
    [
      o.id,
      vendorName,
      o.transit?.trackingNo ?? '',
      o.transit?.carrier ?? '',
      o.transit?.driver ?? '',
      ...o.lines.map((l) => nameOf(l.productId) ?? ''),
    ].some((t) => t.toLowerCase().includes(needle))
  );
}

/** The stored orders with this session's over them, received ones marked, newest first. */
export function mergePurchases(
  base: PurchaseOrder[],
  session: Record<string, PurchaseOrder>,
  receipts: GoodsReceipt[],
): PurchaseOrder[] {
  const received = new Set(receipts.filter((r) => r.status === 'received').map((r) => r.id));
  return [...base.filter((o) => !session[o.id]), ...Object.values(session)]
    .map((o) =>
      o.receiptId !== null && received.has(o.receiptId) && o.status !== 'received'
        ? { ...o, status: 'received' as const }
        : o,
    )
    .sort((a, b) => numberOf(b.id) - numberOf(a.id));
}

export function nextPurchaseId(orders: Pick<PurchaseOrder, 'id'>[]): string {
  return `${PURCHASE_PREFIX}${Math.max(2000, ...orders.map((o) => numberOf(o.id))) + 1}`;
}

/** The goods receipt a delivered order makes: the same lines, at its warehouse. */
export function receiptForPurchase(
  order: PurchaseOrder,
  facts: { id: string; vendorName: string; date: string; receivedBy: string | null },
): GoodsReceipt {
  return {
    id: facts.id,
    supplierId: order.vendorId,
    supplierName: facts.vendorName,
    date: facts.date,
    reference: order.id,
    location: order.location,
    receivedBy: facts.receivedBy,
    status: 'received',
    lines: order.lines.map(({ productId, quantity }) => ({ productId, quantity })),
    units: purchaseUnits(order.lines),
  };
}

export function mergeVendors(base: Vendor[], session: Record<string, Vendor>): Vendor[] {
  return [...base.filter((v) => !session[v.id]), ...Object.values(session)].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}

export function nextVendorId(ids: string[]): string {
  const top = Math.max(0, ...ids.map(numberOf));
  return `sup-${String(top + 1).padStart(2, '0')}`;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/;

/** What is wrong with a vendor form, by field. others: the names already taken. */
export function vendorErrors(
  d: VendorDraft,
  others: string[],
): Partial<Record<keyof VendorDraft, string>> {
  const e: Partial<Record<keyof VendorDraft, string>> = {};
  const name = d.name.trim();
  if (!name) e.name = 'Enter the vendor’s name.';
  else if (others.some((o) => o.toLowerCase() === name.toLowerCase()))
    e.name = 'There is already a vendor with this name.';
  if (!d.contact.trim()) e.contact = 'Enter who to speak to.';
  const digits = d.phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  if (!d.phone.trim()) e.phone = 'Enter a phone number.';
  else if (digits.length !== 10) e.phone = 'Enter a 10 digit number.';
  if (d.email.trim() && !EMAIL.test(d.email.trim())) e.email = 'Enter an email like name@firm.in.';
  if (!d.area.trim()) e.area = 'Enter the area.';
  if (d.gstin.trim() && !GSTIN.test(d.gstin.trim().toUpperCase()))
    e.gstin = 'A GSTIN has 15 characters, like 36AAAAA0000A1Z5.';
  if (!/^\d{1,3}$/.test(d.leadDays.trim())) e.leadDays = 'Enter a whole number of days.';
  return e;
}

/** Name, area, contact, phone or what they supply contains the text. */
export function vendorMatches(v: Vendor, q: string): boolean {
  const needle = q.trim().toLowerCase();
  return (
    !needle ||
    [v.name, v.area, v.contact, v.phone, v.supplies].some((t) => t.toLowerCase().includes(needle))
  );
}

export const paymentTerms = (days: number) =>
  days === 0 ? 'Paid on delivery' : `${days} days after the invoice`;

/** "Phenyl 5 L, Glass cleaner 500 ml" */
export const lineNames = (
  lines: { productId: string }[],
  nameOf: (id: string) => string | undefined,
) => lines.map((l) => nameOf(l.productId) ?? l.productId).join(', ');

/** One vendor's orders and deliveries, newest first. Drafts of an order show as the order. */
export function purchaseHistory(
  vendorId: string,
  orders: PurchaseOrder[],
  receipts: GoodsReceipt[],
  costOf: (id: string) => number,
  nameOf: (id: string) => string | undefined,
): PurchaseHistoryRow[] {
  const own = orders.filter((o) => o.vendorId === vendorId);
  const linked = new Set(own.map((o) => o.receiptId));
  const byReceipt = new Map(receipts.map((r) => [r.id, r]));
  return [
    ...own.map((o): PurchaseHistoryRow => {
      const receipt = o.receiptId === null ? undefined : byReceipt.get(o.receiptId);
      return {
        id: o.id,
        date: o.status === 'received' ? (receipt?.date ?? o.expectedOn) : o.orderedOn,
        orderId: o.id,
        receiptId: o.status === 'received' ? o.receiptId : null,
        units: purchaseUnits(o.lines),
        amount: purchaseTotal(o.lines),
        status: o.status,
        items: lineNames(o.lines, nameOf),
      };
    }),
    // Deliveries recorded without an order, at today's cost.
    ...receipts
      .filter((r) => r.supplierId === vendorId && !linked.has(r.id))
      .map((r): PurchaseHistoryRow => ({
        id: r.id,
        date: r.date,
        orderId: null,
        receiptId: r.id,
        units: r.units,
        amount: r.lines.reduce((sum, l) => sum + l.quantity * costOf(l.productId), 0),
        status: r.status === 'received' ? 'received' : 'in-transit',
        items: lineNames(r.lines, nameOf),
      })),
  ].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

/** A vendor contract with fewer days left than this is ending soon. */
export const CONTRACT_ENDING_DAYS = 60;

export function vendorContractStatus(
  c: Pick<VendorContract, 'start' | 'end'>,
  today: string,
): VendorContractStatus {
  if (c.end < today) return 'ended';
  if (c.start > today) return 'upcoming';
  return daysBetween(today, c.end) < CONTRACT_ENDING_DAYS ? 'ending' : 'active';
}

export const BILL_MAX_BYTES = 10 * 1024 * 1024;

/** Why a file cannot be added as a bill, or null. */
export function billError(file: { name: string; type: string; size: number }): string | null {
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name))
    return `${file.name} is not a PDF.`;
  if (file.size === 0) return `${file.name} is empty.`;
  if (file.size > BILL_MAX_BYTES) return `${file.name} is larger than 10 MB.`;
  return null;
}

/** "820 KB", "2.4 MB". */
export const fileSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
