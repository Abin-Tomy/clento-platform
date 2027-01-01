import 'server-only';
import { customers } from '@/mocks/customers';
import { orders } from '@/mocks/orders';
import { products } from '@/mocks/products';
import { stockRequests } from '@/mocks/stockRequests';
import { storeOwnProducts, stores } from '@/mocks/stores';
import type { StockRequest } from '@/types/request';
import { getOperations } from './customerApp';

/*
 * Stock requests from the stores and from customers. TODO(api): no module covers them yet; the
 * stores' belong with Catalog and stock, the customers' with the customer app (docs/STATUS.md).
 */

const productNames = new Map([...products, ...storeOwnProducts].map((p) => [p.id, p.name]));
const sourceNames = new Map([...stores, ...customers].map((s) => [s.id, s.name]));

const requests: StockRequest[] = stockRequests.map((r) => {
  const sourceName = sourceNames.get(r.sourceId);
  if (!sourceName) throw new Error(`${r.id}: unknown ${r.from} ${r.sourceId}`);
  const counted = r.from === 'customer' ? getOperations(r.sourceId).materials : [];
  const lines = r.lines.map(({ productId, left, quantity, sent }) => {
    const name = productNames.get(productId);
    if (!name) throw new Error(`${r.id}: unknown product ${productId}`);
    const now = left ?? counted.find((m) => m.productId === productId)?.inHand;
    if (now === undefined) throw new Error(`${r.id}: ${productId} is not counted there`);
    if ((sent === undefined) !== (r.status === 'waiting'))
      throw new Error(`${r.id}: units sent do not match its status`);
    return { productId, name, left: now, quantity, sent: sent ?? null };
  });
  if (r.from === 'customer' && r.status === 'sent') {
    const order = orders.find((o) => o.id === r.orderId);
    const same =
      order?.customerId === r.sourceId &&
      lines.every((l) => order.items.find((i) => i.productId === l.productId)?.quantity === l.sent);
    if (!same) throw new Error(`${r.id} does not match order ${r.orderId}`);
  }
  return {
    ...r,
    sourceName,
    lines,
    answeredAt: r.answeredAt ?? null,
    answeredBy: r.answeredBy ?? null,
    reason: r.reason ?? '',
    orderId: r.orderId ?? null,
    person: r.person ?? null,
    deliveredAt: r.deliveredAt ?? null,
  };
});

export async function getStockRequests(): Promise<StockRequest[]> {
  return requests;
}
