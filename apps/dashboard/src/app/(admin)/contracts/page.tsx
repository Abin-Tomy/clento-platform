import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ContractsFromUrl, ContractsView } from '@/components/contracts/ContractsView';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import { getContracts } from '@/lib/data/contracts';

const meta = getPageMeta('/contracts');

export const metadata: Metadata = { title: meta.title };

/*
 * Contracts (13). Static: the list reads ?status=, ?q= and ?page= in the browser and adds the
 * contracts created in this session. The static HTML is the default list (the Suspense
 * fallback) until the URL is read.
 */
export default async function ContractsPage() {
  const props = {
    meta,
    contracts: await getContracts(),
    noDataIllustration: <Illustration name="empty" height={96} />,
  };
  return (
    <Suspense fallback={<ContractsView {...props} search="" />}>
      <ContractsFromUrl {...props} />
    </Suspense>
  );
}
