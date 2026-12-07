import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Plus, TrayArrowDown } from '@phosphor-icons/react/ssr';
import { ComplaintsBoard } from '@/components/complaints/ComplaintsBoard';
import { ComplaintsFromUrl } from '@/components/complaints/ComplaintsFromUrl';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { getPageMeta } from '@/config/pages';
import { getComplaints } from '@/lib/data/complaints';

const meta = getPageMeta('/complaints');

export const metadata: Metadata = { title: meta.title };

/*
 * 16 at 1440, rail closed: 328px tickets, 634px conversation and 288px details columns, 24px
 * apart. URL state (?status=, ?c=) is read in the browser so the page stays static.
 */
export default async function ComplaintsPage() {
  const data = await getComplaints();
  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          actions={
            <>
              {/* TODO(export): download tickets as CSV. */}
              <Button variant="secondary" icon={TrayArrowDown}>
                Export
              </Button>
              {/* TODO(complaints): the new ticket form. */}
              <Button>
                <Plus size={16} weight="bold" aria-hidden />
                New ticket
              </Button>
            </>
          }
        />
      }
    >
      <Suspense fallback={<ComplaintsBoard data={data} params={{ status: null, c: null }} />}>
        <ComplaintsFromUrl data={data} />
      </Suspense>
    </PageFrame>
  );
}
