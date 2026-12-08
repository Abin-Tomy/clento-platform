/*
 * Goods received rules shared by the server data layer, the Goods received screens and the
 * in-memory session (recording or receiving a receipt). Pure functions: no mock imports and no
 * 'server-only'.
 *
 *   A receipt is a draft until it is received. Only receiving moves stock: each line adds its
 *   quantity to on-hand units at the receipt's location (an adjustment with reason received).
 *   Receipts are listed newest first: by date, then by number.
 */
import type { StockAdjustment } from '@/types/inventory';
import type { GoodsReceipt, ReceiptStatus, ReceiptTab } from '@/types/receipt';

export const RECEIPT_TABS: readonly ReceiptTab[] = ['all', 'draft', 'received'];
export const RECEIPT_TAB_LABELS: Record<ReceiptTab, string> = {
  all: 'All',
  draft: 'Draft',
  received: 'Received',
};
export const RECEIPT_STATUS_LABELS: Record<ReceiptStatus, string> = {
  draft: 'Draft',
  received: 'Received',
};

export const RECEIPT_PREFIX = 'GRN-';

const numberOf = (id: string) => Number(id.slice(RECEIPT_PREFIX.length)) || 0;

/** Newest first: date, then receipt number. */
export function sortReceipts(receipts: GoodsReceipt[]): GoodsReceipt[] {
  return [...receipts].sort(
    (a, b) => b.date.localeCompare(a.date) || numberOf(b.id) - numberOf(a.id),
  );
}

/** The stored receipts with this session's new or changed ones in place of the old versions. */
export function mergeReceipts(base: GoodsReceipt[], session: GoodsReceipt[]): GoodsReceipt[] {
  const byId = new Map(base.map((r) => [r.id, r]));
  for (const r of session) byId.set(r.id, r);
  return sortReceipts([...byId.values()]);
}

/** The number the next receipt gets: one past the highest so far. */
export function nextReceiptId(receipts: GoodsReceipt[]): string {
  const top = receipts.reduce((max, r) => Math.max(max, numberOf(r.id)), 1000);
  return `${RECEIPT_PREFIX}${top + 1}`;
}

/** Receipts matching a search: number, supplier or reference contains it (any case). */
export function searchReceipts(receipts: GoodsReceipt[], q: string): GoodsReceipt[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return receipts;
  return receipts.filter((r) =>
    [r.id, r.supplierName, r.reference].some((text) => text.toLowerCase().includes(needle)),
  );
}

export function receiptCounts(receipts: GoodsReceipt[]): Record<ReceiptTab, number> {
  const draft = receipts.filter((r) => r.status === 'draft').length;
  return { all: receipts.length, draft, received: receipts.length - draft };
}

export const inTab = (receipts: GoodsReceipt[], tab: ReceiptTab) =>
  tab === 'all' ? receipts : receipts.filter((r) => r.status === tab);

/** The stock adjustments receiving this receipt makes. */
export function receiptAdjustments(receipt: GoodsReceipt): StockAdjustment[] {
  return receipt.lines.map((line) => ({
    productId: line.productId,
    location: receipt.location,
    change: line.quantity,
    reason: 'received',
  }));
}

/** "120 units" from the line quantities. */
export const unitsOf = (lines: GoodsReceipt['lines']) =>
  lines.reduce((sum, line) => sum + line.quantity, 0);

/** A whole number of units above zero, or null. */
export function parseQuantity(text: string): number | null {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
