import 'server-only';
import { customers } from '@/mocks/customers';
import { orders } from '@/mocks/orders';
import { products } from '@/mocks/products';
import type { SearchIndex } from '@/types/search';
import { NOW_TIME, orderTotal } from './orders';
import { TODAY } from './today';

/*
 * The quick search index (search.ts runs the matching). Product stock is the available figure the
 * Products list shows. A product's other size variants are listed under their own size, named
 * from the product name with its own size swapped (Floor cleaner 5 L, Floor cleaner 1 L), with
 * the variant's stock. Orders newest first, only those placed up to now.
 */
function productEntries(): SearchIndex['products'] {
  return products.flatMap((p) => {
    const own = { id: p.id, productId: p.id, name: p.name, sku: p.sku, stock: p.stock };
    const self = p.variants?.find((v) => v.sku === p.sku);
    if (!p.variants || !self || !p.name.endsWith(` ${self.value}`)) return [own];
    const base = p.name.slice(0, -self.value.length - 1);
    const others = p.variants
      .filter((v) => v !== self)
      .map((v) => ({
        id: v.id,
        productId: p.id,
        name: `${base} ${v.value}`,
        sku: v.sku,
        stock: v.stock,
      }));
    return [own, ...others];
  });
}

const customerName = new Map(customers.map((c) => [c.id, c.name]));

const index: SearchIndex = {
  products: productEntries(),
  customers: customers.map((c) => ({ id: c.id, name: c.name, area: c.area })),
  orders: orders
    .filter((o) => o.date < TODAY || (o.date === TODAY && o.time <= NOW_TIME))
    .sort((a, b) => b.id - a.id)
    .map((o) => ({
      id: o.id,
      customerName: customerName.get(o.customerId) ?? 'Unknown customer',
      total: orderTotal(o),
    })),
};

export async function getSearchIndex(): Promise<SearchIndex> {
  return index;
}
