import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { getPageMeta } from '@/config/pages';

const meta = getPageMeta('/inventory');

export const metadata: Metadata = { title: meta.title };

export default function InventoryPage() {
  return <PageHeader breadcrumb={meta.breadcrumb} title={meta.title} subtitle={meta.subtitle} />;
}
