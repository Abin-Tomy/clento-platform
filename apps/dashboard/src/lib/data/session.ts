import 'server-only';
import type { SessionBaseline } from '@/types/session';
import { getLocations, getStockLines } from './inventory';
import { NOW_TIME, formatWhen, getDispatchOptions, getOrderSummary, getToPackIds } from './orders';
import { getStockRequests } from './requests';
import { TODAY } from './today';

/**
 * What the in-memory session needs: the stock lines, the to-pack orders and the dispatch choices.
 * The admin layout passes it to the session provider; client components apply
 * src/lib/data/rules.ts to it.
 */
export async function getSessionBaseline(): Promise<SessionBaseline> {
  const [stock, summary, ids, dispatch, locations, requests] = await Promise.all([
    getStockLines(),
    getOrderSummary(),
    getToPackIds(),
    getDispatchOptions(),
    getLocations(),
    getStockRequests(),
  ]);
  return {
    stock,
    toPack: summary.toPack,
    toPackIds: ids.all,
    toPackTodayIds: ids.today,
    locations,
    drivers: dispatch.drivers,
    slots: dispatch.slots,
    requests,
    packedAt: formatWhen(TODAY, NOW_TIME),
    today: TODAY,
    now: NOW_TIME,
  };
}
