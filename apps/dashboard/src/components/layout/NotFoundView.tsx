import type { ReactNode } from 'react';
import { House } from '@phosphor-icons/react/ssr';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageFrame } from './PageFrame';
import { PageHeader } from './PageHeader';

/**
 * Not found inside the dashboard shell: unknown routes (the (admin) catch-all) and unknown
 * order or product ids (notFound() in their pages). One content-sized card with a way back.
 */
export function NotFoundView({ illustration }: { illustration: ReactNode }) {
  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb="Not found"
          title="Page not found"
          subtitle="The link may be old, or the record was removed."
          spacing="tight"
        />
      }
    >
      <Card fill as="section" aria-label="Page not found" className="mt-[3px] min-w-0">
        <EmptyState
          title="We could not find that page"
          description="Check the address, or go back to Overview and look for it from there."
          illustration={illustration}
          action={
            <Button href="/overview" icon={House}>
              Back to Overview
            </Button>
          }
        />
      </Card>
    </PageFrame>
  );
}
