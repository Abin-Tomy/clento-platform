'use client';

import { useMemo } from 'react';
import {
  useLiveAvailability,
  useLivePurchases,
  useLiveReceipts,
  useLiveStock,
  useSession,
} from '@/components/session/SessionProvider';
import { mergeVendors, suggestedUnits } from '@/lib/data/purchaseRules';
import { stockAt } from '@/lib/data/rules';
import type { GoodsReceipt } from '@/types/receipt';
import type { PurchaseOrder, Vendor, VendorProduct, VendorsData } from '@/types/vendor';

/** A vendor's product with its live stock. */
export interface LiveVendorProduct extends VendorProduct {
  available: number;
  low: boolean;
  /** Units to order to get back to a comfortable level; 0 while there is enough. */
  suggested: number;
}

export interface LiveVendors {
  vendors: Vendor[];
  vendorById: Map<string, Vendor>;
  products: LiveVendorProduct[];
  productById: Map<string, LiveVendorProduct>;
  receipts: GoodsReceipt[];
  orders: PurchaseOrder[];
  locationNames: Record<string, string>;
}

/**
 * Everything the vendor screens and Inventory's incoming orders show, with this session's
 * vendors, products, receipts, orders and stock merged in, so they always agree.
 */
export function useVendors(data: VendorsData): LiveVendors {
  const { changes } = useSession();
  const receipts = useLiveReceipts(data.receipts);
  const orders = useLivePurchases(data.orders, receipts);
  const availability = useLiveAvailability();
  const stock = useLiveStock();

  return useMemo(() => {
    const vendors = mergeVendors(data.vendors, changes.vendors);
    const idByName = new Map(vendors.map((v) => [v.name, v.id]));
    const known = new Map(data.vendorProducts.map((p) => [p.id, p]));
    const saved = Object.values(changes.products)
      .filter((p) => p.status !== 'archived')
      .flatMap((p): VendorProduct[] => {
        const vendorId = idByName.get(p.vendor);
        return vendorId === undefined
          ? []
          : [
              {
                id: p.id,
                vendorId,
                name: p.name,
                sku: p.sku,
                unit: known.get(p.id)?.unit ?? 'Unit',
                image: p.images[0] ?? '',
                category: p.category,
                cost: p.cost,
                price: p.price,
              },
            ];
      });
    const reorder = new Map(stock.map((l) => [l.productId, l]));
    const products = [...data.vendorProducts.filter((p) => !changes.products[p.id]), ...saved]
      .map((p): LiveVendorProduct => {
        const line = reorder.get(p.id);
        const live = availability.get(p.id);
        return {
          ...p,
          available: live?.available ?? 0,
          low: live?.low ?? false,
          suggested: line ? suggestedUnits(stockAt(line, 'all').available, line.reorderLevel) : 0,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
    return {
      vendors,
      vendorById: new Map(vendors.map((v) => [v.id, v])),
      products,
      productById: new Map(products.map((p) => [p.id, p])),
      receipts,
      orders,
      locationNames: Object.fromEntries(data.locations.map((l) => [l.id, l.short])),
    };
  }, [data, changes.vendors, changes.products, availability, stock, receipts, orders]);
}
