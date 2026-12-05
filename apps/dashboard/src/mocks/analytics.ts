// Mock data. Read it only through src/lib/data, never from a page or component.
import type { DailyStat, MonthlyStat } from '@/types/analytics';

/** Revenue (rupees) and order count per day, 1 Sep to 3 Dec 2026. Today is summed from bookings and orders. */
export const dailyStats: DailyStat[] = [
  {
    date: '2026-09-01',
    revenue: 44200,
    orders: 40,
  },
  {
    date: '2026-09-02',
    revenue: 46200,
    orders: 43,
  },
  {
    date: '2026-09-03',
    revenue: 47700,
    orders: 40,
  },
  {
    date: '2026-09-04',
    revenue: 47800,
    orders: 42,
  },
  {
    date: '2026-09-05',
    revenue: 47900,
    orders: 38,
  },
  {
    date: '2026-09-06',
    revenue: 42100,
    orders: 30,
  },
  {
    date: '2026-09-07',
    revenue: 47000,
    orders: 36,
  },
  {
    date: '2026-09-08',
    revenue: 49000,
    orders: 32,
  },
  {
    date: '2026-09-09',
    revenue: 46800,
    orders: 30,
  },
  {
    date: '2026-09-10',
    revenue: 49000,
    orders: 25,
  },
  {
    date: '2026-09-11',
    revenue: 45700,
    orders: 27,
  },
  {
    date: '2026-09-12',
    revenue: 49900,
    orders: 25,
  },
  {
    date: '2026-09-13',
    revenue: 37900,
    orders: 20,
  },
  {
    date: '2026-09-14',
    revenue: 50500,
    orders: 26,
  },
  {
    date: '2026-09-15',
    revenue: 45300,
    orders: 26,
  },
  {
    date: '2026-09-16',
    revenue: 43300,
    orders: 29,
  },
  {
    date: '2026-09-17',
    revenue: 41200,
    orders: 32,
  },
  {
    date: '2026-09-18',
    revenue: 41400,
    orders: 36,
  },
  {
    date: '2026-09-19',
    revenue: 40400,
    orders: 39,
  },
  {
    date: '2026-09-20',
    revenue: 27600,
    orders: 35,
  },
  {
    date: '2026-09-21',
    revenue: 38400,
    orders: 40,
  },
  {
    date: '2026-09-22',
    revenue: 39400,
    orders: 41,
  },
  {
    date: '2026-09-23',
    revenue: 41600,
    orders: 43,
  },
  {
    date: '2026-09-24',
    revenue: 42600,
    orders: 40,
  },
  {
    date: '2026-09-25',
    revenue: 45100,
    orders: 39,
  },
  {
    date: '2026-09-26',
    revenue: 47300,
    orders: 34,
  },
  {
    date: '2026-09-27',
    revenue: 36300,
    orders: 29,
  },
  {
    date: '2026-09-28',
    revenue: 44000,
    orders: 31,
  },
  {
    date: '2026-09-29',
    revenue: 45900,
    orders: 27,
  },
  {
    date: '2026-09-30',
    revenue: 47000,
    orders: 26,
  },
  {
    date: '2026-10-01',
    revenue: 48400,
    orders: 24,
  },
  {
    date: '2026-10-02',
    revenue: 50300,
    orders: 23,
  },
  {
    date: '2026-10-03',
    revenue: 52400,
    orders: 25,
  },
  {
    date: '2026-10-04',
    revenue: 46500,
    orders: 21,
  },
  {
    date: '2026-10-05',
    revenue: 53500,
    orders: 28,
  },
  {
    date: '2026-10-06',
    revenue: 53800,
    orders: 31,
  },
  {
    date: '2026-10-07',
    revenue: 51900,
    orders: 33,
  },
  {
    date: '2026-10-08',
    revenue: 52800,
    orders: 34,
  },
  {
    date: '2026-10-09',
    revenue: 50800,
    orders: 38,
  },
  {
    date: '2026-10-10',
    revenue: 47500,
    orders: 42,
  },
  {
    date: '2026-10-11',
    revenue: 36300,
    orders: 37,
  },
  {
    date: '2026-10-12',
    revenue: 42400,
    orders: 41,
  },
  {
    date: '2026-10-13',
    revenue: 45600,
    orders: 42,
  },
  {
    date: '2026-10-14',
    revenue: 47700,
    orders: 40,
  },
  {
    date: '2026-10-15',
    revenue: 45800,
    orders: 38,
  },
  {
    date: '2026-10-16',
    revenue: 45400,
    orders: 36,
  },
  {
    date: '2026-10-17',
    revenue: 46900,
    orders: 34,
  },
  {
    date: '2026-10-18',
    revenue: 34800,
    orders: 22,
  },
  {
    date: '2026-10-19',
    revenue: 43700,
    orders: 26,
  },
  {
    date: '2026-10-20',
    revenue: 43400,
    orders: 25,
  },
  {
    date: '2026-10-21',
    revenue: 41700,
    orders: 25,
  },
  {
    date: '2026-10-22',
    revenue: 41200,
    orders: 25,
  },
  {
    date: '2026-10-23',
    revenue: 45500,
    orders: 26,
  },
  {
    date: '2026-10-24',
    revenue: 44400,
    orders: 25,
  },
  {
    date: '2026-10-25',
    revenue: 39400,
    orders: 23,
  },
  {
    date: '2026-10-26',
    revenue: 53700,
    orders: 32,
  },
  {
    date: '2026-10-27',
    revenue: 56000,
    orders: 36,
  },
  {
    date: '2026-10-28',
    revenue: 53900,
    orders: 37,
  },
  {
    date: '2026-10-29',
    revenue: 53900,
    orders: 41,
  },
  {
    date: '2026-10-30',
    revenue: 51300,
    orders: 42,
  },
  {
    date: '2026-10-31',
    revenue: 51000,
    orders: 42,
  },
  {
    date: '2026-11-01',
    revenue: 45000,
    orders: 35,
  },
  {
    date: '2026-11-02',
    revenue: 53000,
    orders: 40,
  },
  {
    date: '2026-11-03',
    revenue: 54500,
    orders: 39,
  },
  {
    date: '2026-11-04',
    revenue: 54600,
    orders: 35,
  },
  {
    date: '2026-11-05',
    revenue: 51600,
    orders: 33,
  },
  {
    date: '2026-11-06',
    revenue: 54500,
    orders: 29,
  },
  {
    date: '2026-11-07',
    revenue: 51800,
    orders: 27,
  },
  {
    date: '2026-11-08',
    revenue: 42700,
    orders: 20,
  },
  {
    date: '2026-11-09',
    revenue: 47900,
    orders: 23,
  },
  {
    date: '2026-11-10',
    revenue: 44300,
    orders: 22,
  },
  {
    date: '2026-11-11',
    revenue: 43800,
    orders: 24,
  },
  {
    date: '2026-11-12',
    revenue: 40900,
    orders: 27,
  },
  {
    date: '2026-11-13',
    revenue: 40600,
    orders: 29,
  },
  {
    date: '2026-11-14',
    revenue: 42800,
    orders: 31,
  },
  {
    date: '2026-11-15',
    revenue: 34800,
    orders: 29,
  },
  {
    date: '2026-11-16',
    revenue: 46700,
    orders: 37,
  },
  {
    date: '2026-11-17',
    revenue: 50300,
    orders: 41,
  },
  {
    date: '2026-11-18',
    revenue: 49900,
    orders: 41,
  },
  {
    date: '2026-11-19',
    revenue: 51100,
    orders: 41,
  },
  {
    date: '2026-11-20',
    revenue: 48300,
    orders: 41,
  },
  {
    date: '2026-11-21',
    revenue: 47100,
    orders: 39,
  },
  {
    date: '2026-11-22',
    revenue: 38300,
    orders: 33,
  },
  {
    date: '2026-11-23',
    revenue: 53100,
    orders: 38,
  },
  {
    date: '2026-11-24',
    revenue: 53600,
    orders: 35,
  },
  {
    date: '2026-11-25',
    revenue: 56700,
    orders: 31,
  },
  {
    date: '2026-11-26',
    revenue: 78400,
    orders: 19,
  },
  {
    date: '2026-11-27',
    revenue: 57500,
    orders: 28,
  },
  {
    date: '2026-11-28',
    revenue: 60100,
    orders: 25,
  },
  {
    date: '2026-11-29',
    revenue: 51900,
    orders: 19,
  },
  {
    date: '2026-11-30',
    revenue: 56600,
    orders: 25,
  },
  {
    date: '2026-12-01',
    revenue: 53600,
    orders: 36,
  },
  {
    date: '2026-12-02',
    revenue: 51100,
    orders: 41,
  },
  {
    date: '2026-12-03',
    revenue: 49200,
    orders: 45,
  },
];

/** Revenue and orders per month, Dec 2024 to Aug 2026. Later months are summed from dailyStats. */
export const monthlyStats: MonthlyStat[] = [
  {
    month: '2024-12',
    revenue: 999300,
    orders: 686,
  },
  {
    month: '2025-01',
    revenue: 1047800,
    orders: 719,
  },
  {
    month: '2025-02',
    revenue: 1073900,
    orders: 731,
  },
  {
    month: '2025-03',
    revenue: 1114000,
    orders: 757,
  },
  {
    month: '2025-04',
    revenue: 1098600,
    orders: 772,
  },
  {
    month: '2025-05',
    revenue: 1113100,
    orders: 773,
  },
  {
    month: '2025-06',
    revenue: 1107200,
    orders: 749,
  },
  {
    month: '2025-07',
    revenue: 1103500,
    orders: 764,
  },
  {
    month: '2025-08',
    revenue: 1081200,
    orders: 733,
  },
  {
    month: '2025-09',
    revenue: 1094900,
    orders: 761,
  },
  {
    month: '2025-10',
    revenue: 1139900,
    orders: 773,
  },
  {
    month: '2025-11',
    revenue: 1201400,
    orders: 837,
  },
  {
    month: '2025-12',
    revenue: 1223300,
    orders: 854,
  },
  {
    month: '2026-01',
    revenue: 1280400,
    orders: 895,
  },
  {
    month: '2026-02',
    revenue: 1328900,
    orders: 919,
  },
  {
    month: '2026-03',
    revenue: 1339000,
    orders: 929,
  },
  {
    month: '2026-04',
    revenue: 1374200,
    orders: 944,
  },
  {
    month: '2026-05',
    revenue: 1350700,
    orders: 924,
  },
  {
    month: '2026-06',
    revenue: 1350000,
    orders: 935,
  },
  {
    month: '2026-07',
    revenue: 1341700,
    orders: 929,
  },
  {
    month: '2026-08',
    revenue: 1348900,
    orders: 927,
  },
];
