// Mock data. Read it only through src/lib/data, never from a page or component.
import type { LocationId, StockLocation } from '@/types/inventory';

export const locations: StockLocation[] = [
  { id: 'main', name: 'Hyderabad main warehouse', short: 'Main warehouse' },
  { id: 'hitec', name: 'Hitec City hub', short: 'Hitec City hub' },
];

/**
 * ON-HAND units per product and location (11-inventory). A product's locations add up to its
 * on-hand total: available stock in products.ts plus the units reserved by orders still to
 * pack, which sit in the main warehouse. So the Products list, the product edit Inventory table
 * and the low stock count do not change. The data layer checks the sums when it loads.
 * A product with no hitec entry is not stocked at the hub.
 */
export const stockByLocation: Record<
  string,
  Partial<Record<LocationId, number>> & { main: number }
> = {
  'floor-cleaner': { main: 56, hitec: 10 },
  'garbage-bags': { main: 10, hitec: 4 },
  'glass-cleaner': { main: 40, hitec: 12 },
  gloves: { main: 19 },
  'hand-wash': { main: 18 },
  'microfibre-cloth': { main: 63, hitec: 30 },
  phenyl: { main: 10 },
  'toilet-cleaner': { main: 17, hitec: 8 },
  'mop-refill': { main: 85 },
  'scrub-pads': { main: 140 },
  'dishwash-liquid': { main: 52 },
  'air-freshener': { main: 75 },
  'urinal-cubes': { main: 46 },
  'tissue-rolls': { main: 80, hitec: 40 },
  'paper-towels': { main: 96 },
  'floor-squeegee': { main: 34 },
  'surface-disinfectant': { main: 40 },
  'kitchen-degreaser': { main: 28 },
  'face-masks': { main: 210 },
  'hand-sanitiser': { main: 64, hitec: 24 },
  'bin-liners': { main: 130 },
  'steel-polish': { main: 36 },
  'diffuser-refill': { main: 44 },
  'safety-goggles': { main: 30 },
  'toilet-brush': { main: 58 },
  'eco-floor-cleaner': { main: 40 },
  'compostable-bags': { main: 60 },
  'foam-soap-refill': { main: 25 },
  bleach: { main: 7 },
  'cotton-mop': { main: 4 },
  'naphthalene-balls': { main: 11 },
  'glass-wiper': { main: 3 },
};
