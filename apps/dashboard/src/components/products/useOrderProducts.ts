'use client';

import { useMemo } from 'react';
import { useSession } from '@/components/session/SessionProvider';
import { withSavedOrderProducts } from '@/lib/data/productRules';
import type { OrderProduct } from '@/types/order';

/** The products an order can take, with this session's edits and additions. */
export function useOrderProducts(stored: OrderProduct[]): OrderProduct[] {
  const { changes } = useSession();
  return useMemo(
    () => withSavedOrderProducts(stored, changes.products),
    [stored, changes.products],
  );
}
