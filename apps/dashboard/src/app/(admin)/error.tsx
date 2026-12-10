'use client';

import { useEffect } from 'react';
import { ArrowClockwise, House, WarningCircle } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';

/** A page failed to render: shown inside the shell, so the rail and topbar still work. */
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // TODO(api): report to error monitoring once it exists.
    console.error(error);
  }, [error]);

  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb="Error"
          title="Something went wrong"
          subtitle="This page could not load."
          spacing="tight"
        />
      }
    >
      <Card fill as="section" aria-label="Error" className="mt-[3px] min-w-0">
        <EmptyState
          icon={WarningCircle}
          title="This page could not load"
          description="Try again. If it keeps failing, go back to Overview."
          action={
            <div className="flex flex-wrap justify-center gap-[9px]">
              <Button icon={ArrowClockwise} onClick={() => retry()}>
                Try again
              </Button>
              <Button variant="secondary" href="/overview" icon={House}>
                Back to Overview
              </Button>
            </div>
          }
        />
      </Card>
    </PageFrame>
  );
}
