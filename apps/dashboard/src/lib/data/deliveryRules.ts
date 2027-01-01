/*
 * Deliveries coming in, for the Products page: what vendors bring to the warehouses (purchase
 * orders) and what the warehouses send to the stores (stock requests), with who brings it. Pure
 * functions: no mock imports and no 'server-only'.
 */
import type { Delivery, DeliveryStatus, DeliveryTab } from '@/types/delivery';
import type { StockRequest } from '@/types/request';
import type { PurchaseOrder, PurchaseStatus } from '@/types/vendor';

export const DELIVERY_TABS: readonly DeliveryTab[] = ['all', 'on-the-way', 'expected', 'delivered'];
export const DELIVERY_TAB_LABELS: Record<DeliveryTab, string> = {
  all: 'All',
  'on-the-way': 'On the way',
  expected: 'Expected',
  delivered: 'Delivered',
};

const STATUS: Record<Exclude<PurchaseStatus, 'cancelled'>, DeliveryStatus> = {
  ordered: 'expected',
  confirmed: 'expected',
  'in-transit': 'on-the-way',
  received: 'delivered',
};
const ORDER: DeliveryStatus[] = ['on-the-way', 'expected', 'delivered'];

interface Names {
  vendor: (id: string) => string;
  product: (id: string) => string;
  location: (id: string) => string;
}

/** On the way first, then the next expected, then the latest delivered. */
export function buildDeliveries(
  orders: PurchaseOrder[],
  requests: StockRequest[],
  names: Names,
): Delivery[] {
  const fromVendors = orders.flatMap((o): Delivery[] => {
    if (o.status === 'cancelled') return [];
    const status = STATUS[o.status];
    const t = o.transit;
    return [
      {
        id: o.id,
        kind: 'vendor',
        from: names.vendor(o.vendorId),
        to: names.location(o.location),
        status,
        at: status === 'delivered' ? (o.events.at(-1)?.at ?? o.expectedOn) : o.expectedOn,
        company: t?.carrier ?? '',
        trackingNo: t?.trackingNo ?? '',
        person: t ? { name: t.driver, phone: t.phone, vehicle: t.vehicle } : null,
        lines: o.lines.map((l) => ({
          productId: l.productId,
          name: names.product(l.productId),
          quantity: l.quantity,
        })),
        href: `/vendors?tab=orders&o=${o.id}`,
      },
    ];
  });
  const toStores = requests
    .filter((r) => r.from === 'store' && r.status === 'sent')
    .map((r): Delivery => ({
      id: r.id,
      kind: 'store',
      from: 'Our warehouses',
      to: r.sourceName,
      status: r.deliveredAt ? 'delivered' : 'on-the-way',
      at: r.deliveredAt ?? r.answeredAt ?? r.at,
      company: 'Clento',
      trackingNo: '',
      person: r.person,
      lines: r.lines
        .filter((l) => l.sent)
        .map((l) => ({ productId: l.productId, name: l.name, quantity: l.sent ?? 0 })),
      href: `/stores/${r.sourceId}?tab=requests`,
    }));
  return [...fromVendors, ...toStores].sort(
    (a, b) =>
      ORDER.indexOf(a.status) - ORDER.indexOf(b.status) ||
      (a.status === 'expected' ? a.at.localeCompare(b.at) : b.at.localeCompare(a.at)),
  );
}

export const inDeliveryTab = (d: Delivery, tab: DeliveryTab) => tab === 'all' || d.status === tab;

/** Delivery person, phone, vehicle, carrier, number, place or a product contains the text. */
export function deliveryMatches(d: Delivery, q: string): boolean {
  const needle = q.trim().toLowerCase();
  const digits = needle.replace(/\s/g, '');
  return (
    !needle ||
    [
      d.id,
      d.from,
      d.to,
      d.company,
      d.trackingNo,
      d.person?.name ?? '',
      d.person?.vehicle ?? '',
      ...d.lines.map((l) => l.name),
    ].some((t) => t.toLowerCase().includes(needle)) ||
    (d.person?.phone ?? '').replace(/\s/g, '').includes(digits)
  );
}

export const deliveryUnits = (d: Delivery) => d.lines.reduce((sum, l) => sum + l.quantity, 0);
