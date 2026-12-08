import 'server-only';
import { products } from '@/mocks/products';
import { receipts } from '@/mocks/receipts';
import { locations, stockByLocation } from '@/mocks/stock';
import { suppliers } from '@/mocks/suppliers';
import { teamMembers } from '@/mocks/team';
import type { GoodsReceipt, GoodsReceivedData, ReceiptProduct } from '@/types/receipt';
import { sortReceipts, unitsOf } from './receiptRules';
import { TODAY } from './today';

/*
 * Goods received (step 18): receipts of stock from manufacturers. The products a line can name
 * are the items Inventory lists (archived products are left out), each tied to the supplier whose
 * name is its vendor. Received receipts are already counted in the stock mock; receiving one in
 * the session adds its lines to the stock (receiptRules.ts, SessionProvider).
 */

const supplierByName = new Map(suppliers.map((s) => [s.name, s]));
const supplierById = new Map(suppliers.map((s) => [s.id, s]));
const memberName = new Map(teamMembers.map((m) => [m.id, m.name]));

const receiptProducts: ReceiptProduct[] = products
  .filter((p) => p.status !== 'archived')
  .map((p) => {
    const supplier = supplierByName.get(p.vendor);
    if (!supplier) throw new Error(`No supplier for ${p.id}'s vendor ${p.vendor} in suppliers.ts`);
    return { id: p.id, name: p.name, sku: p.sku, unit: p.unit, supplierId: supplier.id };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

const productById = new Map(receiptProducts.map((p) => [p.id, p]));

const resolved: GoodsReceipt[] = sortReceipts(
  receipts.map((r) => {
    const supplier = supplierById.get(r.supplierId);
    if (!supplier) throw new Error(`${r.id}: no supplier ${r.supplierId}`);
    for (const line of r.lines) {
      const product = productById.get(line.productId);
      if (!product || product.supplierId !== supplier.id)
        throw new Error(`${r.id}: ${line.productId} is not made by ${supplier.name}`);
      if (r.location === 'hitec' && stockByLocation[line.productId]?.hitec === undefined)
        throw new Error(`${r.id}: the hub does not stock ${line.productId}`);
    }
    if ((r.status === 'received') !== (r.receivedBy !== null))
      throw new Error(`${r.id}: only a received receipt names who received it`);
    const receivedBy = r.receivedBy === null ? null : (memberName.get(r.receivedBy) ?? null);
    return { ...r, supplierName: supplier.name, receivedBy, units: unitsOf(r.lines) };
  }),
);

export async function getGoodsReceivedData(): Promise<GoodsReceivedData> {
  return {
    receipts: resolved,
    suppliers: [...suppliers].sort((a, b) => a.name.localeCompare(b.name)),
    products: receiptProducts,
    locations,
    today: TODAY,
  };
}
