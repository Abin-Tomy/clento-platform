import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { getPageMeta } from '@/config/pages';

const meta = getPageMeta('/purchase-orders');

export const metadata: Metadata = { title: meta.title };

export default function PurchaseOrdersPage() {
  return <PageHeader breadcrumb={meta.breadcrumb} title={meta.title} subtitle={meta.subtitle} />;
}
