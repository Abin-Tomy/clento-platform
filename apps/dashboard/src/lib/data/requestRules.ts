/*
 * Stock request rules shared by the server data layer and the pages that list them. Pure
 * functions: no mock imports and no 'server-only'.
 *
 *   A store or a customer asks; Clento sends the stock or declines. Nobody here asks them.
 *   A store gets its units straight from the warehouses, main first: they leave Inventory when
 *   they are sent. A customer gets an order, like any other order.
 *   No more is sent than is available (on hand less what orders to pack have reserved).
 */
import type { LocationId, StockAdjustment, StockLine } from '@/types/inventory';
import type { RequestLine, RequestStatus, RequestTab, StockRequest } from '@/types/request';

export const REQUEST_TABS: readonly RequestTab[] = ['all', 'waiting', 'sent', 'declined'];
export const REQUEST_TAB_LABELS: Record<RequestTab, string> = {
  all: 'All',
  waiting: 'Waiting',
  sent: 'Stock sent',
  declined: 'Declined',
};
export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  waiting: 'Waiting',
  sent: 'Stock sent',
  declined: 'Declined',
};

const numberOf = (id: string) => Number(id.replace(/\D/g, '')) || 0;

/** The stored requests with this session's over them: waiting ones first, then the newest. */
export function mergeRequests(
  base: StockRequest[],
  session: Record<string, StockRequest>,
): StockRequest[] {
  const waiting = (r: StockRequest) => (r.status === 'waiting' ? 0 : 1);
  return [...base.filter((r) => !session[r.id]), ...Object.values(session)].sort(
    (a, b) => waiting(a) - waiting(b) || numberOf(b.id) - numberOf(a.id),
  );
}

export const nextRequestId = (all: Pick<StockRequest, 'id'>[]) =>
  `SR-${Math.max(200, ...all.map((r) => numberOf(r.id))) + 1}`;

/** Units of a line that can go now. */
export const sendable = (line: Pick<RequestLine, 'quantity'>, available: number | undefined) =>
  Math.min(line.quantity, Math.max(0, available ?? 0));

/** Takes units off the shelves for a store: the main warehouse first, then the hub. */
export function takeUnits(line: StockLine, units: number): StockAdjustment[] {
  let left = units;
  return (['main', 'hitec'] as LocationId[]).flatMap((location) => {
    const { onHand, committed } = line.stock[location];
    const take = Math.min(left, Math.max(0, onHand - committed));
    left -= take;
    return take > 0
      ? [{ productId: line.productId, location, change: -take, reason: 'store' as const }]
      : [];
  });
}

/** Create order with what can be sent of a customer's request; saving it answers the request. */
export function requestOrderHref(
  r: StockRequest,
  availableOf: (productId: string) => number | undefined,
): string {
  const items = r.lines
    .map((l) => ({ id: l.productId, units: sendable(l, availableOf(l.productId)) }))
    .filter((l) => l.units > 0)
    .map((l) => `${l.id}:${l.units}`);
  return `/orders/new?customer=${r.sourceId}&items=${items.join(',')}&request=${r.id}`;
}

/** Where the request is listed: the store's own page or the customer's. */
export const requestSourceHref = (r: Pick<StockRequest, 'from' | 'sourceId'>) =>
  r.from === 'store'
    ? `/stores/${r.sourceId}?tab=requests`
    : `/customers/${r.sourceId}?tab=materials`;
