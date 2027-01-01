import 'server-only';
import { products } from '@/mocks/products';
import { purchaseOrders } from '@/mocks/purchaseOrders';
import { receipts } from '@/mocks/receipts';
import { suppliers } from '@/mocks/suppliers';
import { vendorContracts } from '@/mocks/vendorContracts';
import type { VendorProduct, VendorsData } from '@/types/vendor';
import { getGoodsReceivedData } from './receipts';

/*
 * Vendors: who Clento buys from, what each provides at today's prices, the goods received from
 * them and the orders placed with them. Orders point at their goods receipts, so a delivery is
 * counted once. TODO(api): the Catalog and stock module (docs/routes/catalog-and-stock.md).
 */

const vendorIdByName = new Map(suppliers.map((s) => [s.name, s.id]));

const vendorProducts: VendorProduct[] = products
  .filter((p) => p.status !== 'archived')
  .flatMap((p) => {
    const vendorId = vendorIdByName.get(p.vendor);
    return vendorId === undefined
      ? []
      : [
          {
            id: p.id,
            vendorId,
            name: p.name,
            sku: p.sku,
            unit: p.unit,
            image: p.image,
            category: p.category,
            cost: p.cost ?? null,
            price: p.price,
          },
        ];
  })
  .sort((a, b) => a.name.localeCompare(b.name));

// The mocks must agree: an order's lines are its vendor's products, and its receipt's lines.
const vendorOf = new Map(vendorProducts.map((p) => [p.id, p.vendorId]));
const receiptById = new Map(receipts.map((r) => [r.id, r]));
for (const o of purchaseOrders) {
  for (const line of o.lines)
    if (vendorOf.get(line.productId) !== o.vendorId)
      throw new Error(`${o.id}: ${line.productId} is not from ${o.vendorId}`);
  if (o.receiptId === null) {
    if (o.status === 'received') throw new Error(`${o.id}: received without a receipt`);
    continue;
  }
  const r = receiptById.get(o.receiptId);
  const same =
    r !== undefined &&
    r.supplierId === o.vendorId &&
    r.location === o.location &&
    (r.status === 'received') === (o.status === 'received') &&
    JSON.stringify(r.lines) ===
      JSON.stringify(o.lines.map(({ productId, quantity }) => ({ productId, quantity })));
  if (!same) throw new Error(`${o.id} does not match its receipt ${o.receiptId}`);
}

for (const c of vendorContracts)
  for (const id of c.productIds)
    if (vendorOf.get(id) !== c.vendorId)
      throw new Error(`${c.id}: ${id} is not from ${c.vendorId}`);
const contracts = [...vendorContracts].sort((a, b) => b.start.localeCompare(a.start));

export async function getVendorsData(): Promise<VendorsData> {
  return {
    ...(await getGoodsReceivedData()),
    vendors: suppliers,
    vendorProducts,
    orders: purchaseOrders,
    contracts,
  };
}

export async function getVendorIds(): Promise<string[]> {
  return suppliers.map((s) => s.id);
}
