// Mock data. Read it only through src/lib/data, never from a page or component.
import type { DailyStat, MonthlyStat } from '@/types/analytics';

/**
 * Per day, 1 Sep to 3 Dec 2026: bookings revenue (rupees) and order count. Total revenue is built
 * in src/lib/data/revenue.ts; bookingsRevenue is used only for days without booking records or
 * booking counts.
 */
export const dailyStats: DailyStat[] = [
  {
    date: '2026-09-01',
    bookingsRevenue: 44200,
    orders: 40,
  },
  {
    date: '2026-09-02',
    bookingsRevenue: 46200,
    orders: 43,
  },
  {
    date: '2026-09-03',
    bookingsRevenue: 47700,
    orders: 40,
  },
  {
    date: '2026-09-04',
    bookingsRevenue: 47800,
    orders: 42,
  },
  {
    date: '2026-09-05',
    bookingsRevenue: 47900,
    orders: 38,
  },
  {
    date: '2026-09-06',
    bookingsRevenue: 42100,
    orders: 30,
  },
  {
    date: '2026-09-07',
    bookingsRevenue: 47000,
    orders: 36,
  },
  {
    date: '2026-09-08',
    bookingsRevenue: 49000,
    orders: 32,
  },
  {
    date: '2026-09-09',
    bookingsRevenue: 46800,
    orders: 30,
  },
  {
    date: '2026-09-10',
    bookingsRevenue: 49000,
    orders: 25,
  },
  {
    date: '2026-09-11',
    bookingsRevenue: 45700,
    orders: 27,
  },
  {
    date: '2026-09-12',
    bookingsRevenue: 49900,
    orders: 25,
  },
  {
    date: '2026-09-13',
    bookingsRevenue: 37900,
    orders: 20,
  },
  {
    date: '2026-09-14',
    bookingsRevenue: 50500,
    orders: 26,
  },
  {
    date: '2026-09-15',
    bookingsRevenue: 45300,
    orders: 26,
  },
  {
    date: '2026-09-16',
    bookingsRevenue: 43300,
    orders: 29,
  },
  {
    date: '2026-09-17',
    bookingsRevenue: 41200,
    orders: 32,
  },
  {
    date: '2026-09-18',
    bookingsRevenue: 41400,
    orders: 36,
  },
  {
    date: '2026-09-19',
    bookingsRevenue: 40400,
    orders: 39,
  },
  {
    date: '2026-09-20',
    bookingsRevenue: 27600,
    orders: 35,
  },
  {
    date: '2026-09-21',
    bookingsRevenue: 38400,
    orders: 40,
  },
  {
    date: '2026-09-22',
    bookingsRevenue: 39400,
    orders: 41,
  },
  {
    date: '2026-09-23',
    bookingsRevenue: 41600,
    orders: 43,
  },
  {
    date: '2026-09-24',
    bookingsRevenue: 42600,
    orders: 40,
  },
  {
    date: '2026-09-25',
    bookingsRevenue: 45100,
    orders: 39,
  },
  {
    date: '2026-09-26',
    bookingsRevenue: 47300,
    orders: 34,
  },
  {
    date: '2026-09-27',
    bookingsRevenue: 36300,
    orders: 29,
  },
  {
    date: '2026-09-28',
    bookingsRevenue: 44000,
    orders: 31,
  },
  {
    date: '2026-09-29',
    bookingsRevenue: 45900,
    orders: 27,
  },
  {
    date: '2026-09-30',
    bookingsRevenue: 47000,
    orders: 26,
  },
  {
    date: '2026-10-01',
    bookingsRevenue: 48400,
    orders: 24,
  },
  {
    date: '2026-10-02',
    bookingsRevenue: 50300,
    orders: 23,
  },
  {
    date: '2026-10-03',
    bookingsRevenue: 52400,
    orders: 25,
  },
  {
    date: '2026-10-04',
    bookingsRevenue: 46500,
    orders: 21,
  },
  {
    date: '2026-10-05',
    bookingsRevenue: 53500,
    orders: 28,
  },
  {
    date: '2026-10-06',
    bookingsRevenue: 53800,
    orders: 31,
  },
  {
    date: '2026-10-07',
    bookingsRevenue: 51900,
    orders: 33,
  },
  {
    date: '2026-10-08',
    bookingsRevenue: 52800,
    orders: 34,
  },
  {
    date: '2026-10-09',
    bookingsRevenue: 50800,
    orders: 38,
  },
  {
    date: '2026-10-10',
    bookingsRevenue: 47500,
    orders: 42,
  },
  {
    date: '2026-10-11',
    bookingsRevenue: 36300,
    orders: 37,
  },
  {
    date: '2026-10-12',
    bookingsRevenue: 42400,
    orders: 41,
  },
  {
    date: '2026-10-13',
    bookingsRevenue: 45600,
    orders: 42,
  },
  {
    date: '2026-10-14',
    bookingsRevenue: 47700,
    orders: 40,
  },
  {
    date: '2026-10-15',
    bookingsRevenue: 45800,
    orders: 38,
  },
  {
    date: '2026-10-16',
    bookingsRevenue: 45400,
    orders: 36,
  },
  {
    date: '2026-10-17',
    bookingsRevenue: 46900,
    orders: 34,
  },
  {
    date: '2026-10-18',
    bookingsRevenue: 34800,
    orders: 22,
  },
  {
    date: '2026-10-19',
    bookingsRevenue: 43700,
    orders: 26,
  },
  {
    date: '2026-10-20',
    bookingsRevenue: 43400,
    orders: 25,
  },
  {
    date: '2026-10-21',
    bookingsRevenue: 41700,
    orders: 25,
  },
  {
    date: '2026-10-22',
    bookingsRevenue: 41200,
    orders: 25,
  },
  {
    date: '2026-10-23',
    bookingsRevenue: 45500,
    orders: 26,
  },
  {
    date: '2026-10-24',
    bookingsRevenue: 44400,
    orders: 25,
  },
  {
    date: '2026-10-25',
    bookingsRevenue: 39400,
    orders: 23,
  },
  {
    date: '2026-10-26',
    bookingsRevenue: 53700,
    orders: 32,
  },
  {
    date: '2026-10-27',
    bookingsRevenue: 56000,
    orders: 36,
  },
  {
    date: '2026-10-28',
    bookingsRevenue: 53900,
    orders: 37,
  },
  {
    date: '2026-10-29',
    bookingsRevenue: 53900,
    orders: 41,
  },
  {
    date: '2026-10-30',
    bookingsRevenue: 51300,
    orders: 42,
  },
  {
    date: '2026-10-31',
    bookingsRevenue: 51000,
    orders: 42,
  },
  {
    date: '2026-11-01',
    bookingsRevenue: 45000,
    orders: 35,
  },
  {
    date: '2026-11-02',
    bookingsRevenue: 53000,
    orders: 40,
  },
  {
    date: '2026-11-03',
    bookingsRevenue: 54500,
    orders: 39,
  },
  {
    date: '2026-11-04',
    bookingsRevenue: 54600,
    orders: 35,
  },
  {
    date: '2026-11-05',
    bookingsRevenue: 51600,
    orders: 33,
  },
  {
    date: '2026-11-06',
    bookingsRevenue: 54500,
    orders: 29,
  },
  {
    date: '2026-11-07',
    bookingsRevenue: 51800,
    orders: 27,
  },
  {
    date: '2026-11-08',
    bookingsRevenue: 42700,
    orders: 20,
  },
  {
    date: '2026-11-09',
    bookingsRevenue: 47900,
    orders: 23,
  },
  {
    date: '2026-11-10',
    bookingsRevenue: 44300,
    orders: 22,
  },
  {
    date: '2026-11-11',
    bookingsRevenue: 43800,
    orders: 24,
  },
  {
    date: '2026-11-12',
    bookingsRevenue: 40900,
    orders: 27,
  },
  {
    date: '2026-11-13',
    bookingsRevenue: 40600,
    orders: 29,
  },
  {
    date: '2026-11-14',
    bookingsRevenue: 42800,
    orders: 31,
  },
  {
    date: '2026-11-15',
    bookingsRevenue: 34800,
    orders: 29,
  },
  {
    date: '2026-11-16',
    bookingsRevenue: 46700,
    orders: 37,
  },
  {
    date: '2026-11-17',
    bookingsRevenue: 50300,
    orders: 41,
  },
  {
    date: '2026-11-18',
    bookingsRevenue: 49900,
    orders: 41,
  },
  {
    date: '2026-11-19',
    bookingsRevenue: 51100,
    orders: 41,
  },
  {
    date: '2026-11-20',
    bookingsRevenue: 48300,
    orders: 41,
  },
  {
    date: '2026-11-21',
    bookingsRevenue: 47100,
    orders: 39,
  },
  {
    date: '2026-11-22',
    bookingsRevenue: 38300,
    orders: 33,
  },
  {
    date: '2026-11-23',
    bookingsRevenue: 53100,
    orders: 38,
  },
  {
    date: '2026-11-24',
    bookingsRevenue: 53600,
    orders: 35,
  },
  {
    date: '2026-11-25',
    bookingsRevenue: 56700,
    orders: 31,
  },
  {
    date: '2026-11-26',
    bookingsRevenue: 78400,
    orders: 19,
  },
  {
    date: '2026-11-27',
    bookingsRevenue: 57500,
    orders: 28,
  },
  {
    date: '2026-11-28',
    bookingsRevenue: 60100,
    orders: 25,
  },
  {
    date: '2026-11-29',
    bookingsRevenue: 51900,
    orders: 19,
  },
  {
    date: '2026-11-30',
    bookingsRevenue: 56600,
    orders: 25,
  },
  {
    date: '2026-12-01',
    bookingsRevenue: 53600,
    orders: 36,
  },
  {
    date: '2026-12-02',
    bookingsRevenue: 51100,
    orders: 41,
  },
  {
    date: '2026-12-03',
    bookingsRevenue: 49200,
    orders: 45,
  },
];

/**
 * Per month, Dec 2024 to Aug 2026: bookings revenue (rupees) and order count. Total revenue is
 * built in src/lib/data/revenue.ts; later months are summed from the daily figures.
 */
export const monthlyStats: MonthlyStat[] = [
  {
    month: '2024-12',
    bookingsRevenue: 999300,
    orders: 686,
  },
  {
    month: '2025-01',
    bookingsRevenue: 1047800,
    orders: 719,
  },
  {
    month: '2025-02',
    bookingsRevenue: 1073900,
    orders: 731,
  },
  {
    month: '2025-03',
    bookingsRevenue: 1114000,
    orders: 757,
  },
  {
    month: '2025-04',
    bookingsRevenue: 1098600,
    orders: 772,
  },
  {
    month: '2025-05',
    bookingsRevenue: 1113100,
    orders: 773,
  },
  {
    month: '2025-06',
    bookingsRevenue: 1107200,
    orders: 749,
  },
  {
    month: '2025-07',
    bookingsRevenue: 1103500,
    orders: 764,
  },
  {
    month: '2025-08',
    bookingsRevenue: 1081200,
    orders: 733,
  },
  {
    month: '2025-09',
    bookingsRevenue: 1094900,
    orders: 761,
  },
  {
    month: '2025-10',
    bookingsRevenue: 1139900,
    orders: 773,
  },
  {
    month: '2025-11',
    bookingsRevenue: 1201400,
    orders: 837,
  },
  {
    month: '2025-12',
    bookingsRevenue: 1223300,
    orders: 854,
  },
  {
    month: '2026-01',
    bookingsRevenue: 1280400,
    orders: 895,
  },
  {
    month: '2026-02',
    bookingsRevenue: 1328900,
    orders: 919,
  },
  {
    month: '2026-03',
    bookingsRevenue: 1339000,
    orders: 929,
  },
  {
    month: '2026-04',
    bookingsRevenue: 1374200,
    orders: 944,
  },
  {
    month: '2026-05',
    bookingsRevenue: 1350700,
    orders: 924,
  },
  {
    month: '2026-06',
    bookingsRevenue: 1350000,
    orders: 935,
  },
  {
    month: '2026-07',
    bookingsRevenue: 1341700,
    orders: 929,
  },
  {
    month: '2026-08',
    bookingsRevenue: 1348900,
    orders: 927,
  },
];
