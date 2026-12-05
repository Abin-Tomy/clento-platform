// Mock data. Read it only through src/lib/data, never from a page or component.
import type { Order } from '@/types/order';

/** Every store order for today, 4 Dec 2026. Totals come from product prices in the data layer. */
export const orders: Order[] = [
  {
    id: 1201,
    customerId: 'cus-026',
    date: '2026-12-04',
    status: 'to-pack',
    items: [
      {
        productId: 'garbage-bags',
        quantity: 2,
      },
    ],
  },
  {
    id: 1202,
    customerId: 'cus-037',
    date: '2026-12-04',
    status: 'to-pack',
    items: [
      {
        productId: 'glass-cleaner',
        quantity: 2,
      },
      {
        productId: 'toilet-cleaner',
        quantity: 1,
      },
    ],
  },
  {
    id: 1203,
    customerId: 'cus-014',
    date: '2026-12-04',
    status: 'to-pack',
    items: [
      {
        productId: 'garbage-bags',
        quantity: 2,
      },
      {
        productId: 'gloves',
        quantity: 1,
      },
    ],
  },
  {
    id: 1204,
    customerId: 'cus-011',
    date: '2026-12-04',
    status: 'to-pack',
    items: [
      {
        productId: 'microfibre-cloth',
        quantity: 2,
      },
    ],
  },
  {
    id: 1205,
    customerId: 'cus-005',
    date: '2026-12-04',
    status: 'to-pack',
    items: [
      {
        productId: 'floor-cleaner',
        quantity: 2,
      },
      {
        productId: 'gloves',
        quantity: 1,
      },
    ],
  },
  {
    id: 1206,
    customerId: 'cus-056',
    date: '2026-12-04',
    status: 'to-pack',
    items: [
      {
        productId: 'gloves',
        quantity: 1,
      },
      {
        productId: 'hand-wash',
        quantity: 1,
      },
    ],
  },
  {
    id: 1207,
    customerId: 'cus-058',
    date: '2026-12-04',
    status: 'to-pack',
    items: [
      {
        productId: 'microfibre-cloth',
        quantity: 1,
      },
      {
        productId: 'toilet-cleaner',
        quantity: 1,
      },
    ],
  },
  {
    id: 1208,
    customerId: 'cus-060',
    date: '2026-12-04',
    status: 'to-pack',
    items: [
      {
        productId: 'phenyl',
        quantity: 2,
      },
    ],
  },
  {
    id: 1209,
    customerId: 'cus-034',
    date: '2026-12-04',
    status: 'to-pack',
    items: [
      {
        productId: 'floor-cleaner',
        quantity: 2,
      },
    ],
  },
  {
    id: 1210,
    customerId: 'cus-009',
    date: '2026-12-04',
    status: 'to-pack',
    items: [
      {
        productId: 'phenyl',
        quantity: 2,
      },
      {
        productId: 'floor-cleaner',
        quantity: 2,
      },
    ],
  },
  {
    id: 1211,
    customerId: 'cus-043',
    date: '2026-12-04',
    status: 'to-pack',
    items: [
      {
        productId: 'floor-cleaner',
        quantity: 2,
      },
    ],
  },
  {
    id: 1212,
    customerId: 'cus-020',
    date: '2026-12-04',
    status: 'to-pack',
    items: [
      {
        productId: 'toilet-cleaner',
        quantity: 2,
      },
      {
        productId: 'microfibre-cloth',
        quantity: 2,
      },
    ],
  },
  {
    id: 1213,
    customerId: 'cus-044',
    date: '2026-12-04',
    status: 'packed',
    items: [
      {
        productId: 'toilet-cleaner',
        quantity: 2,
      },
      {
        productId: 'glass-cleaner',
        quantity: 1,
      },
    ],
  },
  {
    id: 1214,
    customerId: 'cus-037',
    date: '2026-12-04',
    status: 'packed',
    items: [
      {
        productId: 'garbage-bags',
        quantity: 1,
      },
    ],
  },
  {
    id: 1215,
    customerId: 'cus-006',
    date: '2026-12-04',
    status: 'packed',
    items: [
      {
        productId: 'floor-cleaner',
        quantity: 2,
      },
      {
        productId: 'toilet-cleaner',
        quantity: 1,
      },
    ],
  },
  {
    id: 1216,
    customerId: 'cus-038',
    date: '2026-12-04',
    status: 'packed',
    items: [
      {
        productId: 'gloves',
        quantity: 1,
      },
    ],
  },
  {
    id: 1217,
    customerId: 'cus-024',
    date: '2026-12-04',
    status: 'packed',
    items: [
      {
        productId: 'glass-cleaner',
        quantity: 2,
      },
      {
        productId: 'toilet-cleaner',
        quantity: 1,
      },
    ],
  },
  {
    id: 1218,
    customerId: 'cus-032',
    date: '2026-12-04',
    status: 'packed',
    items: [
      {
        productId: 'microfibre-cloth',
        quantity: 2,
      },
    ],
  },
  {
    id: 1219,
    customerId: 'cus-016',
    date: '2026-12-04',
    status: 'packed',
    items: [
      {
        productId: 'phenyl',
        quantity: 2,
      },
    ],
  },
  {
    id: 1220,
    customerId: 'cus-005',
    date: '2026-12-04',
    status: 'packed',
    items: [
      {
        productId: 'microfibre-cloth',
        quantity: 1,
      },
      {
        productId: 'hand-wash',
        quantity: 1,
      },
    ],
  },
  {
    id: 1221,
    customerId: 'cus-058',
    date: '2026-12-04',
    status: 'packed',
    items: [
      {
        productId: 'garbage-bags',
        quantity: 2,
      },
      {
        productId: 'hand-wash',
        quantity: 2,
      },
    ],
  },
  {
    id: 1222,
    customerId: 'cus-035',
    date: '2026-12-04',
    status: 'packed',
    items: [
      {
        productId: 'gloves',
        quantity: 1,
      },
      {
        productId: 'glass-cleaner',
        quantity: 2,
      },
    ],
  },
  {
    id: 1223,
    customerId: 'cus-058',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'glass-cleaner',
        quantity: 2,
      },
      {
        productId: 'hand-wash',
        quantity: 1,
      },
    ],
  },
  {
    id: 1224,
    customerId: 'cus-034',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'floor-cleaner',
        quantity: 2,
      },
      {
        productId: 'gloves',
        quantity: 2,
      },
    ],
  },
  {
    id: 1225,
    customerId: 'cus-004',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'toilet-cleaner',
        quantity: 1,
      },
      {
        productId: 'phenyl',
        quantity: 1,
      },
    ],
  },
  {
    id: 1226,
    customerId: 'cus-005',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'garbage-bags',
        quantity: 1,
      },
    ],
  },
  {
    id: 1227,
    customerId: 'cus-009',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'gloves',
        quantity: 1,
      },
      {
        productId: 'toilet-cleaner',
        quantity: 2,
      },
    ],
  },
  {
    id: 1228,
    customerId: 'cus-011',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'hand-wash',
        quantity: 1,
      },
      {
        productId: 'toilet-cleaner',
        quantity: 1,
      },
    ],
  },
  {
    id: 1229,
    customerId: 'cus-011',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'toilet-cleaner',
        quantity: 1,
      },
    ],
  },
  {
    id: 1230,
    customerId: 'cus-016',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'toilet-cleaner',
        quantity: 1,
      },
    ],
  },
  {
    id: 1231,
    customerId: 'cus-040',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'microfibre-cloth',
        quantity: 1,
      },
      {
        productId: 'phenyl',
        quantity: 1,
      },
    ],
  },
  {
    id: 1232,
    customerId: 'cus-014',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'gloves',
        quantity: 1,
      },
      {
        productId: 'garbage-bags',
        quantity: 1,
      },
    ],
  },
  {
    id: 1233,
    customerId: 'cus-019',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'glass-cleaner',
        quantity: 1,
      },
    ],
  },
  {
    id: 1234,
    customerId: 'cus-041',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'glass-cleaner',
        quantity: 1,
      },
      {
        productId: 'toilet-cleaner',
        quantity: 2,
      },
    ],
  },
  {
    id: 1235,
    customerId: 'cus-034',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'toilet-cleaner',
        quantity: 2,
      },
    ],
  },
  {
    id: 1236,
    customerId: 'cus-013',
    date: '2026-12-04',
    status: 'dispatched',
    items: [
      {
        productId: 'hand-wash',
        quantity: 2,
      },
    ],
  },
  {
    id: 1237,
    customerId: 'cus-034',
    date: '2026-12-04',
    status: 'delivered',
    items: [
      {
        productId: 'gloves',
        quantity: 2,
      },
    ],
  },
  {
    id: 1238,
    customerId: 'cus-045',
    date: '2026-12-04',
    status: 'delivered',
    items: [
      {
        productId: 'floor-cleaner',
        quantity: 1,
      },
    ],
  },
  {
    id: 1239,
    customerId: 'cus-026',
    date: '2026-12-04',
    status: 'delivered',
    items: [
      {
        productId: 'gloves',
        quantity: 1,
      },
    ],
  },
  {
    id: 1240,
    customerId: 'cus-046',
    date: '2026-12-04',
    status: 'delivered',
    items: [
      {
        productId: 'garbage-bags',
        quantity: 1,
      },
      {
        productId: 'microfibre-cloth',
        quantity: 2,
      },
    ],
  },
  {
    id: 1241,
    customerId: 'cus-043',
    date: '2026-12-04',
    status: 'delivered',
    items: [
      {
        productId: 'glass-cleaner',
        quantity: 1,
      },
      {
        productId: 'toilet-cleaner',
        quantity: 2,
      },
    ],
  },
  {
    id: 1242,
    customerId: 'cus-030',
    date: '2026-12-04',
    status: 'delivered',
    items: [
      {
        productId: 'garbage-bags',
        quantity: 1,
      },
      {
        productId: 'glass-cleaner',
        quantity: 1,
      },
    ],
  },
  {
    id: 1243,
    customerId: 'cus-031',
    date: '2026-12-04',
    status: 'delivered',
    items: [
      {
        productId: 'glass-cleaner',
        quantity: 2,
      },
      {
        productId: 'phenyl',
        quantity: 2,
      },
    ],
  },
  {
    id: 1244,
    customerId: 'cus-020',
    date: '2026-12-04',
    status: 'delivered',
    items: [
      {
        productId: 'toilet-cleaner',
        quantity: 1,
      },
    ],
  },
  {
    id: 1245,
    customerId: 'cus-050',
    date: '2026-12-04',
    status: 'delivered',
    items: [
      {
        productId: 'phenyl',
        quantity: 1,
      },
    ],
  },
  {
    id: 1246,
    customerId: 'cus-058',
    date: '2026-12-04',
    status: 'delivered',
    items: [
      {
        productId: 'gloves',
        quantity: 2,
      },
      {
        productId: 'hand-wash',
        quantity: 2,
      },
    ],
  },
  {
    id: 1247,
    customerId: 'cus-024',
    date: '2026-12-04',
    status: 'delivered',
    items: [
      {
        productId: 'phenyl',
        quantity: 1,
      },
      {
        productId: 'floor-cleaner',
        quantity: 1,
      },
    ],
  },
  {
    id: 1248,
    customerId: 'cus-030',
    date: '2026-12-04',
    status: 'delivered',
    items: [
      {
        productId: 'microfibre-cloth',
        quantity: 1,
      },
    ],
  },
];
