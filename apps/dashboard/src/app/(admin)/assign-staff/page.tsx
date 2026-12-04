import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { getPageMeta } from '@/config/pages';

const meta = getPageMeta('/assign-staff');

export const metadata: Metadata = { title: meta.title };

export default function AssignStaffPage() {
  return <PageHeader breadcrumb={meta.breadcrumb} title={meta.title} subtitle={meta.subtitle} />;
}
