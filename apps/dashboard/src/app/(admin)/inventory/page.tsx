import type { Metadata } from 'next';
import { InventoryView } from '@/components/inventory/InventoryView';
import { EmptyState } from '@/components/ui/EmptyState';
import { getPageMeta } from '@/config/pages';
import { getLocations } from '@/lib/data/inventory';

const meta = getPageMeta('/inventory');

export const metadata: Metadata = { title: meta.title };

/*
 * Inventory (11-inventory). Static: the stock lines reach the client through the admin
 * layout's session baseline, and the list reads ?location=, ?q= and ?page= in the browser.
 */
export default async function InventoryPage() {
  const locations = await getLocations();
  return (
    <InventoryView
      meta={meta}
      locations={locations}
      empty={
        <EmptyState
          as="h3"
          title="No products match"
          description="Check the spelling, clear the search or choose another tab."
        />
      }
    />
  );
}
