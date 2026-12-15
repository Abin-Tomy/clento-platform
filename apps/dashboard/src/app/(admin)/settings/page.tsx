import { Suspense } from 'react';
import type { Metadata } from 'next';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { SettingsBoard } from '@/components/settings/SettingsBoard';
import { SettingsFromUrl } from '@/components/settings/SettingsFromUrl';
import { getPageMeta } from '@/config/pages';
import { getSettingsData } from '@/lib/data/team';

const meta = getPageMeta('/settings');

export const metadata: Metadata = { title: meta.title };

/** Static page: ?tab= is read in the browser (SettingsFromUrl), so no request data is used. */
export default async function SettingsPage() {
  const data = await getSettingsData();
  return (
    <PageFrame
      scroll="page"
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
        />
      }
    >
      <Suspense fallback={<SettingsBoard data={data} tab="team" />}>
        <SettingsFromUrl data={data} />
      </Suspense>
    </PageFrame>
  );
}
