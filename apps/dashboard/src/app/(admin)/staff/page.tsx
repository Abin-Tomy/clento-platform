import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { getPageMeta } from '@/config/pages';

const meta = getPageMeta('/staff');

export const metadata: Metadata = { title: meta.title };

export default function StaffPage() {
  return <PageHeader breadcrumb={meta.breadcrumb} title={meta.title} subtitle={meta.subtitle} />;
}
