'use client';

import { useOptimistic } from 'react';
import { useListParams } from './useListParams';

/**
 * The list row shown in a side panel, bound to one URL param (?c= on Customers, ?s= on Staff).
 * Selecting replaces the history entry and keeps the page, so Back leaves the list rather than
 * stepping through every row looked at. The highlight moves at once (optimistic) while the
 * server renders the panel.
 */
export function useSelectedRow(param: string, current: string | null) {
  const { navigate } = useListParams();
  const [active, setActive] = useOptimistic(current);

  function select(id: string) {
    if (id === active) return;
    navigate({ [param]: id }, { replace: true, resetPage: false, before: () => setActive(id) });
  }

  return { active, select };
}
