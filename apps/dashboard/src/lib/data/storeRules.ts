/*
 * Store rules shared by the server data layer and the Stores pages. Pure functions: no mock
 * imports and no 'server-only'.
 *
 *   A store's stock is the sum of its batches. An expired batch cannot be sold, so it is not on
 *   hand; it shows until someone takes it off the shelf.
 *   running low: fewer units on hand than the product's minimum in that store
 *   expiring soon: some units on hand expire within 60 days
 *   suggested order: enough to be back at twice the minimum
 */
import { daysBetween, isIsoDate, shiftDays } from '@/lib/dates';
import type {
  BatchState,
  MessageChannel,
  Store,
  StoreBatch,
  StoreItem,
  StoreLevel,
  StoreProduct,
  StoreTab,
} from '@/types/store';

export const EXPIRING_DAYS = 60;
/** A product with no minimum of its own in a store. */
export const DEFAULT_MINIMUM = 6;

export const STORE_TABS: readonly StoreTab[] = ['all', 'low', 'expiring', 'expired'];
export const STORE_TAB_LABELS: Record<StoreTab, string> = {
  all: 'All products',
  low: 'Running low',
  expiring: 'Expiring soon',
  expired: 'Expired',
};

export const CHANNEL_LABELS: Record<MessageChannel, string> = {
  whatsapp: 'WhatsApp',
  email: 'Email',
};

export function batchState(b: Pick<StoreBatch, 'expiresOn'>, today: string): BatchState {
  if (b.expiresOn === null) return 'fresh';
  const left = daysBetween(today, b.expiresOn);
  return left < 0 ? 'expired' : left <= EXPIRING_DAYS ? 'expiring' : 'fresh';
}

/** Every product of one store, most urgent first: least stock against its minimum. */
export function storeItems(
  storeId: string,
  products: StoreProduct[],
  batches: StoreBatch[],
  levels: StoreLevel[],
  today: string,
): StoreItem[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  const groups = new Map<string, StoreBatch[]>();
  for (const b of batches)
    if (b.storeId === storeId) groups.set(b.productId, [...(groups.get(b.productId) ?? []), b]);
  const items: StoreItem[] = [];
  for (const [productId, own] of groups) {
    const product = byId.get(productId);
    if (!product) continue;
    const sorted = [...own].sort((a, b) =>
      (a.expiresOn ?? '9999').localeCompare(b.expiresOn ?? '9999'),
    );
    const sellable = sorted.filter((b) => batchState(b, today) !== 'expired');
    const onHand = sellable.reduce((sum, b) => sum + b.quantity, 0);
    const minimum =
      levels.find((l) => l.storeId === storeId && l.productId === productId)?.minimum ??
      DEFAULT_MINIMUM;
    const low = onHand < minimum;
    items.push({
      product,
      batches: sorted,
      onHand,
      expired: sorted
        .filter((b) => batchState(b, today) === 'expired')
        .reduce((sum, b) => sum + b.quantity, 0),
      minimum,
      low,
      nextExpiry: sellable.find((b) => b.quantity > 0 && b.expiresOn !== null)?.expiresOn ?? null,
      expiringSoon: sellable.some((b) => b.quantity > 0 && batchState(b, today) === 'expiring'),
      suggested: low ? minimum * 2 - onHand : 0,
    });
  }
  return items.sort(
    (a, b) =>
      a.onHand / a.minimum - b.onHand / b.minimum || a.product.name.localeCompare(b.product.name),
  );
}

export const inStoreTab = (i: StoreItem, tab: StoreTab) =>
  tab === 'all' || (tab === 'low' ? i.low : tab === 'expiring' ? i.expiringSoon : i.expired > 0);

export const storeCounts = (items: StoreItem[]) =>
  Object.fromEntries(
    STORE_TABS.map((t) => [t, items.filter((i) => inStoreTab(i, t)).length]),
  ) as Record<StoreTab, number>;

export function storeItemMatches(i: StoreItem, q: string): boolean {
  const needle = q.trim().toLowerCase();
  return (
    !needle ||
    [
      i.product.name,
      i.product.sku ?? '',
      i.product.barcode,
      ...i.batches.map((b) => b.batchNo),
    ].some((t) => t.toLowerCase().includes(needle))
  );
}

/** Digits only: a scanner or a paste can bring spaces and dashes along. */
export const cleanBarcode = (text: string) => text.replace(/[\s-]/g, '');

/**
 * Why a barcode cannot be right, or null. Retail barcodes are EAN-13, EAN-8 or UPC-A, whose last
 * digit checks the others, so a misread or mistyped one is caught here.
 */
export function barcodeError(raw: string): string | null {
  const code = cleanBarcode(raw);
  if (!code) return 'Scan or type a barcode.';
  if (!/^\d+$/.test(code)) return 'A barcode has digits only.';
  if (![8, 12, 13].includes(code.length)) return 'A barcode has 8, 12 or 13 digits.';
  const digits = [...code].map(Number);
  const check = digits.pop() ?? 0;
  const sum = digits.reverse().reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check
    ? null
    : 'This barcode does not check out. Scan it again or check the digits.';
}

export const productByBarcode = (products: StoreProduct[], code: string, storeId: string) =>
  products.find(
    (p) => p.barcode === cleanBarcode(code) && (p.storeId === undefined || p.storeId === storeId),
  );

/** The text of a restock message, ready to edit. */
export function restockMessage(
  store: Store,
  items: { name: string; unit: string; onHand: number; quantity: number }[],
): string {
  return [
    `Stock is running low at ${store.name}. Please send:`,
    ...items.map((i) => `- ${i.name}: ${i.quantity} (${i.onHand} left)`),
  ].join('\n');
}

export const nextIntimationId = (all: { id: string }[]) =>
  `INT-${Math.max(200, ...all.map((i) => Number(i.id.replace(/\D/g, '')) || 0)) + 1}`;

/** What a scan carried: the product's barcode and, from a GS1 code, the batch and its dates. */
export interface Scan {
  code: string;
  batchNo?: string;
  madeOn?: string;
  expiresOn?: string;
}

/** YYMMDD to ISO; day 00 means the last day of that month (GS1). */
function gs1Date(text: string): string | undefined {
  const m = /^(\d{2})(\d{2})(\d{2})$/.exec(text);
  if (!m) return undefined;
  const year = `20${m[1]}`;
  if (m[3] !== '00') {
    const day = `${year}-${m[2]}-${m[3]}`;
    return isIsoDate(day) ? day : undefined;
  }
  const first = `${year}-${m[2]}-01`;
  if (!isIsoDate(first)) return undefined;
  const next = shiftDays(first, 31).slice(0, 7);
  return shiftDays(`${next}-01`, -1);
}

/**
 * Reads what a scanner sent. A shop barcode (EAN, UPC) is only the product's number. The GS1
 * codes on cartons (GS1-128, DataMatrix, QR) can hold more: (01) product, (11) batch date,
 * (15) or (17) best before or expiry, (10) batch number, which ends at a separator.
 */
export function readScan(raw: string): Scan {
  const text = raw.trim().replace(/^\][A-Za-z]\d/, '');
  const plain = cleanBarcode(text);
  if (/^\d{1,13}$/.test(plain)) return { code: plain };
  let rest = text.replace(/\((\d{2})\)/g, '\x1d$1').replace(/^\x1d+/, '');
  const scan: Scan = { code: '' };
  while (rest) {
    const ai = rest.slice(0, 2);
    if (ai === '01' && /^01\d{14}/.test(rest)) {
      // A 14 digit number: the 13 digit barcode with a 0 in front.
      scan.code = rest.slice(2, 16).replace(/^0/, '');
      rest = rest.slice(16);
    } else if (['11', '13', '15', '17'].includes(ai) && /^\d{8}/.test(rest)) {
      const day = gs1Date(rest.slice(2, 8));
      if (ai === '11') scan.madeOn = day;
      if (ai === '15' || ai === '17') scan.expiresOn = day;
      rest = rest.slice(8);
    } else if (ai === '10') {
      const end = rest.indexOf('\x1d');
      scan.batchNo = (end < 0 ? rest.slice(2) : rest.slice(2, end)).slice(0, 20);
      rest = end < 0 ? '' : rest.slice(end);
    } else {
      const end = rest.indexOf('\x1d');
      rest = end < 0 ? '' : rest.slice(end);
    }
    rest = rest.replace(/^\x1d+/, '');
  }
  return scan.code ? scan : { code: plain };
}

/** The batch form as typed. */
export interface BatchDraft {
  batchNo: string;
  madeOn: string;
  expiresOn: string;
  noExpiry: boolean;
  quantity: string;
}

export function batchErrors(
  d: BatchDraft,
  today: string,
): Partial<Record<'batchNo' | 'madeOn' | 'expiresOn' | 'quantity', string>> {
  const e: Partial<Record<'batchNo' | 'madeOn' | 'expiresOn' | 'quantity', string>> = {};
  if (!d.batchNo.trim()) e.batchNo = 'Enter the batch number on the pack.';
  if (!isIsoDate(d.madeOn)) e.madeOn = 'Enter the batch date.';
  else if (d.madeOn > today) e.madeOn = 'This date is still to come.';
  if (!d.noExpiry) {
    if (!isIsoDate(d.expiresOn)) e.expiresOn = 'Enter the expiry date.';
    else if (isIsoDate(d.madeOn) && d.expiresOn <= d.madeOn)
      e.expiresOn = 'This is not after the batch date.';
    else if (d.expiresOn < today)
      e.expiresOn = 'This batch has expired. Do not put it on the shelf.';
  }
  const units = d.quantity.trim();
  if (!/^\d+$/.test(units) || Number(units) < 1) e.quantity = 'Enter a whole number above 0.';
  return e;
}
