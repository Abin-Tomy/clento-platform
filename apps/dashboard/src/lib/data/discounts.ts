import 'server-only';
import { discounts } from '@/mocks/discounts';
import { products } from '@/mocks/products';
import type { Discount } from '@/types/discount';
import { TODAY } from './today';

/*
 * Discounts: codes customers type at checkout. TODO(api): checking a code at checkout belongs to
 * the Orders module; until then a code only lives here.
 */
const categories = [...new Set(products.map((p) => p.category))].sort();
for (const d of discounts) {
  if (d.category !== null && !categories.includes(d.category))
    throw new Error(`${d.id}: unknown category ${d.category}`);
}

export async function getDiscountsData(): Promise<{
  discounts: Discount[];
  categories: string[];
  today: string;
}> {
  return { discounts, categories, today: TODAY };
}
