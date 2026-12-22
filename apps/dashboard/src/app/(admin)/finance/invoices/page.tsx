import { Suspense } from 'react';
import type { Metadata } from 'next';
import { InvoicesFromUrl, InvoicesView } from '@/components/finance/InvoicesView';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import { getInvoicesData } from '@/lib/data/finance';

const meta = getPageMeta('/finance/invoices');

export const metadata: Metadata = { title: meta.title };

/*
 * All invoices. Static: the list reads ?status=, ?q= and ?page= in the browser and adds this
 * session's drafts and orders. The static HTML is the default list (the Suspense fallback).
 */
export default async function InvoicesPage() {
  const { invoices, termsDays } = await getInvoicesData();
  const props = {
    meta,
    invoices,
    termsDays,
    noDataIllustration: <Illustration name="empty" height={96} />,
  };
  return (
    <Suspense fallback={<InvoicesView {...props} search="" />}>
      <InvoicesFromUrl {...props} />
    </Suspense>
  );
}
