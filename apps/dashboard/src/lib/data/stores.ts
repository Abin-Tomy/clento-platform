import 'server-only';
import { products } from '@/mocks/products';
import {
  storeBatches,
  storeIntimations,
  storeLevels,
  storeOwnProducts,
  stores,
} from '@/mocks/stores';
import { teamMembers } from '@/mocks/team';
import type { StoreProduct, StoresData } from '@/types/store';
import { barcodeError } from './storeRules';
import { TODAY } from './today';

/*
 * Stores: Clento's physical shops and what is on their shelves, by batch. A store's stock is
 * apart from Inventory, which counts the warehouses. The catalogue products it can add are the
 * ones on sale. TODO(api): no module covers stores yet (docs/STATUS.md).
 */

const catalogue: StoreProduct[] = products
  .filter((p) => p.status === 'active')
  .map((p) => {
    const problem = barcodeError(p.barcode ?? '');
    if (problem) throw new Error(`${p.id}: ${problem}`);
    return {
      id: p.id,
      name: p.name,
      sku: p.sku,
      barcode: p.barcode ?? '',
      unit: p.unit,
      category: p.category,
      vendor: p.vendor,
      image: p.image,
      price: p.price,
    };
  });

const sold = [...catalogue, ...storeOwnProducts];
if (new Set(sold.map((p) => p.barcode)).size !== sold.length)
  throw new Error('Two products share a barcode');
const ids = new Set(sold.map((p) => p.id));
for (const b of storeBatches)
  if (!ids.has(b.productId)) throw new Error(`${b.id}: ${b.productId} is not on sale`);
for (const m of teamMembers)
  if (m.storeId && !stores.some((s) => s.id === m.storeId))
    throw new Error(`${m.id}: unknown store ${m.storeId}`);

export async function getStoresData(): Promise<StoresData> {
  return {
    stores,
    products: sold,
    batches: storeBatches,
    levels: storeLevels,
    intimations: storeIntimations,
    contacts: teamMembers.map(({ id, name, email, role, storeId }) => ({
      id,
      name,
      email,
      role,
      storeId: storeId ?? null,
    })),
    today: TODAY,
  };
}

export async function getStoreIds(): Promise<string[]> {
  return stores.map((s) => s.id);
}

/** Store names for the Store manager role (Settings). */
export async function getStoreNames(): Promise<{ id: string; name: string }[]> {
  return stores.map(({ id, name }) => ({ id, name }));
}
