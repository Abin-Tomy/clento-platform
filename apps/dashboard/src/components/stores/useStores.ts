'use client';

import { useMemo } from 'react';
import { useAccount } from '@/components/session/AccountProvider';
import { useSession } from '@/components/session/SessionProvider';
import { storeItems } from '@/lib/data/storeRules';
import type { Store, StoreIntimation, StoreItem, StoreProduct, StoresData } from '@/types/store';

export interface LiveStores {
  /** The stores this person may open: all of them, or a Store manager's own. */
  stores: Store[];
  products: StoreProduct[];
  /** Newest first. */
  intimations: StoreIntimation[];
  itemsOf: (storeId: string) => StoreItem[];
  /** This person runs one store (role Store manager). */
  isManager: boolean;
}

/** The stores with what was scanned and sent in this session, for the person signed in. */
export function useStores(data: StoresData): LiveStores {
  const { changes } = useSession();
  const { role, storeId } = useAccount();
  const isManager = role === 'store';

  return useMemo(() => {
    const products = [...data.products, ...changes.storeProducts];
    const batches = [...data.batches, ...changes.storeBatches];
    return {
      stores: isManager ? data.stores.filter((s) => s.id === storeId) : data.stores,
      products,
      intimations: [...data.intimations, ...changes.intimations].sort((a, b) =>
        b.id.localeCompare(a.id),
      ),
      itemsOf: (id) => storeItems(id, products, batches, data.levels, data.today),
      isManager,
    };
  }, [data, changes.storeProducts, changes.storeBatches, changes.intimations, isManager, storeId]);
}
