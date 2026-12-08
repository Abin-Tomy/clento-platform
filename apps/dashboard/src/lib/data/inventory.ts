import 'server-only';
import { orders } from '@/mocks/orders';
import { products } from '@/mocks/products';
import { locations, stockByLocation } from '@/mocks/stock';
import type { LocationId, StockLine, StockLocation } from '@/types/inventory';
import { LOCATION_IDS, stockAt } from './rules';

/*
 * Inventory data (11-inventory). On-hand units per location come from src/mocks/stock.ts;
 * committed units are the lines of orders still to pack, held in the main warehouse.
 * The figures (low stock, out of stock, value) are worked out by src/lib/data/rules.ts, the
 * same rules the session uses after packing or adjusting.
 */

/** Units held for orders still to pack, per product. */
export const reservedUnits = new Map<string, number>();
for (const order of orders) {
  if (order.status !== 'to-pack') continue;
  for (const item of order.items)
    reservedUnits.set(item.productId, (reservedUnits.get(item.productId) ?? 0) + item.quantity);
}

const lines: StockLine[] = products.map((p) => {
  const split = stockByLocation[p.id];
  if (!split) throw new Error(`No stock locations for ${p.id} in src/mocks/stock.ts`);
  const committed = reservedUnits.get(p.id) ?? 0;
  const line: StockLine = {
    productId: p.id,
    name: p.name,
    sku: p.sku,
    vendor: p.vendor,
    unit: p.unit,
    status: p.status,
    reorderLevel: p.reorderLevel,
    cost: p.cost ?? 0,
    stockedAt: LOCATION_IDS.filter((id) => split[id] !== undefined),
    stock: {
      main: { onHand: split.main, committed },
      hitec: { onHand: split.hitec ?? 0, committed: 0 },
    },
  };
  // The split must leave the product's available stock exactly as products.ts has it.
  const { available } = stockAt(line, 'all');
  if (available !== p.stock || line.stock.main.onHand < committed)
    throw new Error(
      `Stock split for ${p.id} gives ${available} available, products.ts has ${p.stock}`,
    );
  // Older per-location figures in products.ts (floor cleaner) must agree with the split.
  for (const loc of p.locations ?? []) {
    const id = locations.find((l) => l.name === loc.name)?.id;
    if (!id || line.stock[id].onHand - line.stock[id].committed !== loc.available)
      throw new Error(`products.ts locations for ${p.id} disagree with src/mocks/stock.ts`);
  }
  return line;
});

/** Every product's stock per location, in catalogue order. */
export async function getStockLines(): Promise<StockLine[]> {
  return lines;
}

export async function getLocations(): Promise<StockLocation[]> {
  return locations;
}

/** One product's stock line, or undefined. */
export function stockLineFor(productId: string): StockLine | undefined {
  return lines.find((l) => l.productId === productId);
}

export const locationName = (id: LocationId) => locations.find((l) => l.id === id)?.name ?? id;
