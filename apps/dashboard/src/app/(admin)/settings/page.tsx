import { Suspense } from 'react';
import type { Metadata } from 'next';
import { LockKey } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { SettingsBoard } from '@/components/settings/SettingsBoard';
import { SettingsFromUrl } from '@/components/settings/SettingsFromUrl';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { getPageMeta } from '@/config/pages';
import { getAccount } from '@/lib/data/account';
import { getSettingsData } from '@/lib/data/team';

const meta = getPageMeta('/settings');

export const metadata: Metadata = { title: meta.title };

/**
 * ?tab= is read in the browser (SettingsFromUrl). Admins without the settings permission see a
 * notice instead (the rail hides the item; the API refuses the data anyway).
 */
export default async function SettingsPage() {
  const account = await getAccount();
  const allowed = account.permissions.includes('settings');
  const data = allowed
    ? { ...(await getSettingsData()), managesOwners: account.managesOwners }
    : null;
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
      {data ? (
        <Suspense fallback={<SettingsBoard data={data} tab="team" />}>
          <SettingsFromUrl data={data} />
        </Suspense>
      ) : (
        <Card className="mt-1">
          <EmptyState
            icon={LockKey}
            title="Settings are for Main admins"
            description="Your role does not include Settings. Ask a Main admin if you need to change the team, roles or cities."
          />
        </Card>
      )}
    </PageFrame>
  );
}
