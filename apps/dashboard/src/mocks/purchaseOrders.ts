// Mock data. Read it only through src/lib/data, never from a page or component.
import type { PurchaseOrder } from '@/types/vendor';

/**
 * Orders Clento placed with its vendors, oldest first. Costs per unit are the products' costs on
 * the order's day. A delivered order points at its goods receipt (receipts.ts) and has the same
 * lines; the two draft receipts, GRN-1011 and GRN-1012, belong to orders still on the road.
 */
export const purchaseOrders: PurchaseOrder[] = [
  {
    id: 'PO-2036',
    vendorId: 'sup-04',
    orderedOn: '2026-11-14',
    expectedOn: '2026-11-21',
    location: 'main',
    status: 'received',
    receiptId: 'GRN-1008',
    lines: [
      { productId: 'dishwash-liquid', quantity: 48, cost: 310 },
      { productId: 'surface-disinfectant', quantity: 36, cost: 485 },
      { productId: 'kitchen-degreaser', quantity: 24, cost: 385 },
    ],
    transit: {
      carrier: 'Sri Balaji Transport',
      trackingNo: 'SBT-774120',
      vehicle: 'TS 15 UB 4410',
      phone: '+91 90100 33821',
    },
    events: [
      { at: '2026-11-14T11:05', title: 'Order sent to the vendor' },
      { at: '2026-11-14T16:40', title: 'Order confirmed' },
      { at: '2026-11-20T18:15', title: 'Handed to the carrier', place: 'Patancheru' },
      { at: '2026-11-21T12:30', title: 'Delivered', place: 'Main warehouse' },
    ],
  },
  {
    id: 'PO-2037',
    vendorId: 'sup-03',
    orderedOn: '2026-11-20',
    expectedOn: '2026-11-26',
    location: 'hitec',
    status: 'received',
    receiptId: 'GRN-1009',
    lines: [
      { productId: 'tissue-rolls', quantity: 60, cost: 230 },
      { productId: 'garbage-bags', quantity: 40, cost: 122 },
    ],
    transit: {
      carrier: 'Hyd Polymers van',
      trackingNo: 'HPV-0311',
      vehicle: 'TS 08 UF 2207',
      phone: '+91 90003 58812',
    },
    events: [
      { at: '2026-11-20T10:20', title: 'Order sent to the vendor' },
      { at: '2026-11-20T15:05', title: 'Order confirmed' },
      { at: '2026-11-26T09:40', title: 'Out for delivery', place: 'Cherlapally' },
      { at: '2026-11-26T12:10', title: 'Delivered', place: 'Hitec City hub' },
    ],
  },
  {
    id: 'PO-2038',
    vendorId: 'sup-02',
    orderedOn: '2026-11-27',
    expectedOn: '2026-12-01',
    location: 'main',
    status: 'received',
    receiptId: 'GRN-1010',
    lines: [
      { productId: 'floor-squeegee', quantity: 12, cost: 265 },
      { productId: 'toilet-brush', quantity: 30, cost: 110 },
      { productId: 'safety-goggles', quantity: 20, cost: 135 },
    ],
    transit: {
      carrier: 'Deccan Express Cargo',
      trackingNo: 'DEC-558203',
      vehicle: 'TS 07 UC 9031',
      phone: '+91 99490 61177',
    },
    events: [
      { at: '2026-11-27T12:00', title: 'Order sent to the vendor' },
      { at: '2026-11-28T10:10', title: 'Order confirmed' },
      { at: '2026-11-30T17:45', title: 'Handed to the carrier', place: 'Kukatpally' },
      { at: '2026-12-01T11:20', title: 'Delivered', place: 'Main warehouse' },
    ],
  },
  {
    id: 'PO-2039',
    vendorId: 'sup-02',
    orderedOn: '2026-11-28',
    expectedOn: '2026-12-02',
    location: 'main',
    status: 'cancelled',
    receiptId: null,
    lines: [{ productId: 'gloves', quantity: 40, cost: 380 }],
    transit: null,
    events: [
      { at: '2026-11-28T14:30', title: 'Order sent to the vendor' },
      { at: '2026-11-30T09:15', title: 'Cancelled: price went up, ordered again as PO-2043' },
    ],
  },
  {
    id: 'PO-2040',
    vendorId: 'sup-01',
    orderedOn: '2026-11-30',
    expectedOn: '2026-12-04',
    location: 'main',
    status: 'in-transit',
    receiptId: 'GRN-1011',
    lines: [
      { productId: 'phenyl', quantity: 60, cost: 215 },
      { productId: 'glass-cleaner', quantity: 48, cost: 100 },
    ],
    transit: {
      carrier: 'Aqua Fresh truck',
      trackingNo: 'AFT-20418',
      vehicle: 'TS 08 UK 7316',
      phone: '+91 98480 21345',
    },
    events: [
      { at: '2026-11-30T10:45', title: 'Order sent to the vendor' },
      { at: '2026-11-30T17:20', title: 'Order confirmed' },
      { at: '2026-12-04T09:30', title: 'Loaded', place: 'Jeedimetla' },
      { at: '2026-12-04T12:50', title: 'Out for delivery', place: 'Balanagar' },
    ],
  },
  {
    id: 'PO-2041',
    vendorId: 'sup-03',
    orderedOn: '2026-12-01',
    expectedOn: '2026-12-05',
    location: 'main',
    status: 'in-transit',
    receiptId: 'GRN-1012',
    lines: [
      { productId: 'garbage-bags', quantity: 150, cost: 125 },
      { productId: 'paper-towels', quantity: 60, cost: 195 },
    ],
    transit: {
      carrier: 'Deccan Express Cargo',
      trackingNo: 'DEC-559847',
      vehicle: 'TS 07 UC 9031',
      phone: '+91 99490 61177',
    },
    events: [
      { at: '2026-12-01T11:15', title: 'Order sent to the vendor' },
      { at: '2026-12-01T18:00', title: 'Order confirmed' },
      { at: '2026-12-04T11:10', title: 'Handed to the carrier', place: 'Cherlapally' },
    ],
  },
  {
    id: 'PO-2042',
    vendorId: 'sup-04',
    orderedOn: '2026-12-02',
    expectedOn: '2026-12-08',
    location: 'main',
    status: 'confirmed',
    receiptId: null,
    lines: [
      { productId: 'hand-wash', quantity: 40, cost: 425 },
      { productId: 'toilet-cleaner', quantity: 96, cost: 115 },
    ],
    transit: null,
    events: [
      { at: '2026-12-02T12:20', title: 'Order sent to the vendor' },
      { at: '2026-12-03T10:05', title: 'Order confirmed' },
    ],
  },
  {
    id: 'PO-2043',
    vendorId: 'sup-02',
    orderedOn: '2026-12-03',
    expectedOn: '2026-12-07',
    location: 'main',
    status: 'confirmed',
    receiptId: null,
    lines: [
      { productId: 'gloves', quantity: 60, cost: 365 },
      { productId: 'microfibre-cloth', quantity: 80, cost: 170 },
    ],
    transit: null,
    events: [
      { at: '2026-12-03T09:50', title: 'Order sent to the vendor' },
      { at: '2026-12-03T14:35', title: 'Order confirmed' },
    ],
  },
  {
    id: 'PO-2044',
    vendorId: 'sup-01',
    orderedOn: '2026-12-04',
    expectedOn: '2026-12-09',
    location: 'hitec',
    status: 'ordered',
    receiptId: null,
    lines: [{ productId: 'hand-sanitiser', quantity: 48, cost: 120 }],
    transit: null,
    events: [{ at: '2026-12-04T11:40', title: 'Order sent to the vendor' }],
  },
];
