// Mock data. Read it only through src/lib/data, never from a page or component.
import type { Vendor } from '@/types/vendor';

/**
 * The manufacturers Clento buys from. Each name matches the `vendor` of its products in
 * products.ts, which is how a receipt or purchase order line is tied to its vendor. The GSTINs
 * are made up (36 is Telangana).
 */
export const suppliers: Vendor[] = [
  {
    id: 'sup-01',
    name: 'Aqua Fresh Industries',
    area: 'Jeedimetla',
    contact: 'Suresh Reddy',
    phone: '+91 98480 21345',
    email: 'orders@aquafresh.example',
    address: 'Plot 42, Phase III, IDA Jeedimetla, Hyderabad 500055',
    gstin: '36AABCA1234F1Z5',
    paymentDays: 30,
    leadDays: 4,
    since: '2024-02-12',
    supplies: 'Phenyl, glass care, air care and washroom products',
    notes: 'Delivers with their own truck on weekdays before 4 pm.',
  },
  {
    id: 'sup-02',
    name: 'CleanPro Supplies',
    area: 'Kukatpally',
    contact: 'Farhan Ali',
    phone: '+91 99634 70218',
    email: 'sales@cleanpro.example',
    address: '5-1-118, KPHB Colony Road, Kukatpally, Hyderabad 500072',
    gstin: '36AAGCC5678K1Z2',
    paymentDays: 15,
    leadDays: 3,
    since: '2024-05-06',
    supplies: 'Mops, cloths, brushes and safety gear',
  },
  {
    id: 'sup-03',
    name: 'Hyd Polymers',
    area: 'Cherlapally',
    contact: 'Lakshmi Prasad',
    phone: '+91 90003 58812',
    email: 'dispatch@hydpolymers.example',
    address: 'Shed 17, Phase II, IDA Cherlapally, Hyderabad 500051',
    gstin: '36AADCH9012M1Z8',
    paymentDays: 30,
    leadDays: 5,
    since: '2024-01-22',
    supplies: 'Garbage bags, bin liners, tissue and paper towels',
    notes: 'Minimum order of 100 packs per size.',
  },
  {
    id: 'sup-04',
    name: 'Shine Chem Pvt Ltd',
    area: 'Patancheru',
    contact: 'Anil Kumar',
    phone: '+91 97010 46629',
    email: 'accounts@shinechem.example',
    address: 'Survey 214, Industrial Area, Patancheru, Sangareddy 502319',
    gstin: '36AAKCS3456P1Z1',
    paymentDays: 45,
    leadDays: 6,
    since: '2023-11-15',
    supplies: 'Floor, kitchen and washroom chemicals in 1 L and 5 L cans',
  },
];
