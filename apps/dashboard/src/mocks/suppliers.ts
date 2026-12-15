// Mock data. Read it only through src/lib/data, never from a page or component.
import type { Supplier } from '@/types/receipt';

/**
 * The manufacturers Clento buys from. Each name matches the `vendor` of its products in
 * products.ts, which is how a receipt line is tied to its supplier.
 */
export const suppliers: Supplier[] = [
  {
    id: 'sup-01',
    name: 'Aqua Fresh Industries',
    area: 'Jeedimetla',
    contact: 'Suresh Reddy',
    phone: '+91 98480 21345',
  },
  {
    id: 'sup-02',
    name: 'CleanPro Supplies',
    area: 'Kukatpally',
    contact: 'Farhan Ali',
    phone: '+91 99634 70218',
  },
  {
    id: 'sup-03',
    name: 'Hyd Polymers',
    area: 'Cherlapally',
    contact: 'Lakshmi Prasad',
    phone: '+91 90003 58812',
  },
  {
    id: 'sup-04',
    name: 'Shine Chem Pvt Ltd',
    area: 'Patancheru',
    contact: 'Anil Kumar',
    phone: '+91 97010 46629',
  },
];
