'use client';

import { FilterTabs, type FilterTabsProps } from '@/components/list/FilterTabs';
import { useSession } from '@/components/session/SessionProvider';
import { toPackAfter } from '@/lib/data/rules';

/**
 * The Orders status tabs. The To pack count drops for orders packed in this session that match
 * the current filters (toPackIds, from the server).
 */
export function OrderTabs({
  toPackIds,
  items,
  ...props
}: FilterTabsProps & { toPackIds: number[] }) {
  const { changes } = useSession();
  return (
    <FilterTabs
      {...props}
      items={items.map((item) =>
        item.value === 'to-pack' && item.count !== undefined
          ? { ...item, count: toPackAfter(item.count, toPackIds, changes) }
          : item,
      )}
    />
  );
}
