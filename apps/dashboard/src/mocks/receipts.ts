// Mock data. Read it only through src/lib/data, never from a page or component.
import type { ReceiptRecord } from '@/types/receipt';

/**
 * Goods received notes from 20 Oct to 4 Dec 2026, newest last. Received ones are already part
 * of the on-hand figures in stock.ts, so they do not move stock again; the two drafts are
 * deliveries expected today and tomorrow, not yet counted in. Every line's product is made by
 * the receipt's supplier, and hub receipts only carry products the hub stocks.
 * receivedBy is a team member id (team.ts): Venu N. runs the store, Clento Admin covers for him.
 */
export const receipts: ReceiptRecord[] = [
  {
    id: 'GRN-1001',
    supplierId: 'sup-04',
    date: '2026-10-20',
    reference: 'SC/INV/2026/3381',
    location: 'main',
    receivedBy: 'usr-04',
    status: 'received',
    lines: [
      { productId: 'floor-cleaner', quantity: 60 },
      { productId: 'toilet-cleaner', quantity: 120 },
      { productId: 'hand-wash', quantity: 40 },
    ],
  },
  {
    id: 'GRN-1002',
    supplierId: 'sup-01',
    date: '2026-10-24',
    reference: 'AFI-DC-10582',
    location: 'main',
    receivedBy: 'usr-04',
    status: 'received',
    lines: [
      { productId: 'phenyl', quantity: 80 },
      { productId: 'glass-cleaner', quantity: 96 },
      { productId: 'urinal-cubes', quantity: 50 },
      { productId: 'air-freshener', quantity: 72 },
    ],
  },
  {
    id: 'GRN-1003',
    supplierId: 'sup-03',
    date: '2026-10-29',
    reference: 'HP/2026-27/1147',
    location: 'main',
    receivedBy: 'usr-04',
    status: 'received',
    lines: [
      { productId: 'garbage-bags', quantity: 200 },
      { productId: 'bin-liners', quantity: 150 },
      { productId: 'tissue-rolls', quantity: 120 },
    ],
  },
  {
    id: 'GRN-1004',
    supplierId: 'sup-02',
    date: '2026-11-03',
    reference: 'CPS/0921',
    location: 'main',
    receivedBy: 'usr-01',
    status: 'received',
    lines: [
      { productId: 'gloves', quantity: 60 },
      { productId: 'microfibre-cloth', quantity: 100 },
      { productId: 'scrub-pads', quantity: 80 },
      { productId: 'mop-refill', quantity: 40 },
      { productId: 'face-masks', quantity: 50 },
    ],
  },
  {
    id: 'GRN-1005',
    supplierId: 'sup-04',
    date: '2026-11-08',
    reference: 'SC/INV/2026/3502',
    location: 'hitec',
    receivedBy: 'usr-04',
    status: 'received',
    lines: [
      { productId: 'floor-cleaner', quantity: 20 },
      { productId: 'toilet-cleaner', quantity: 24 },
    ],
  },
  {
    id: 'GRN-1006',
    supplierId: 'sup-01',
    date: '2026-11-12',
    reference: 'AFI-DC-10744',
    location: 'main',
    receivedBy: 'usr-04',
    status: 'received',
    lines: [
      { productId: 'hand-sanitiser', quantity: 96 },
      { productId: 'steel-polish', quantity: 36 },
      { productId: 'diffuser-refill', quantity: 48 },
    ],
  },
  {
    id: 'GRN-1007',
    supplierId: 'sup-02',
    date: '2026-11-17',
    reference: 'CPS/0968',
    location: 'hitec',
    receivedBy: 'usr-04',
    status: 'received',
    lines: [{ productId: 'microfibre-cloth', quantity: 40 }],
  },
  {
    id: 'GRN-1008',
    supplierId: 'sup-04',
    date: '2026-11-21',
    reference: 'SC/INV/2026/3655',
    location: 'main',
    receivedBy: 'usr-01',
    status: 'received',
    lines: [
      { productId: 'dishwash-liquid', quantity: 48 },
      { productId: 'surface-disinfectant', quantity: 36 },
      { productId: 'kitchen-degreaser', quantity: 24 },
    ],
  },
  {
    id: 'GRN-1009',
    supplierId: 'sup-03',
    date: '2026-11-26',
    reference: 'HP/2026-27/1209',
    location: 'hitec',
    receivedBy: 'usr-04',
    status: 'received',
    lines: [
      { productId: 'tissue-rolls', quantity: 60 },
      { productId: 'garbage-bags', quantity: 40 },
    ],
  },
  {
    id: 'GRN-1010',
    supplierId: 'sup-02',
    date: '2026-12-01',
    reference: 'CPS/1012',
    location: 'main',
    receivedBy: 'usr-04',
    status: 'received',
    lines: [
      { productId: 'floor-squeegee', quantity: 12 },
      { productId: 'toilet-brush', quantity: 30 },
      { productId: 'safety-goggles', quantity: 20 },
    ],
  },
  {
    id: 'GRN-1011',
    supplierId: 'sup-01',
    date: '2026-12-04',
    reference: 'AFI-DC-10902',
    location: 'main',
    receivedBy: null,
    status: 'draft',
    lines: [
      { productId: 'phenyl', quantity: 60 },
      { productId: 'glass-cleaner', quantity: 48 },
    ],
  },
  {
    id: 'GRN-1012',
    supplierId: 'sup-03',
    date: '2026-12-05',
    reference: 'HP/2026-27/1251',
    location: 'main',
    receivedBy: null,
    status: 'draft',
    lines: [
      { productId: 'garbage-bags', quantity: 150 },
      { productId: 'paper-towels', quantity: 60 },
    ],
  },
];
