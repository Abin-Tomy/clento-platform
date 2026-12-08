import type { Metadata } from 'next';
import { InventoryView } from '@/components/inventory/InventoryView';
import { Illustration } from '@/components/ui/Illustration';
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
      noDataIllustration={<Illustration name="empty" height={96} />}
    />
  );
}
