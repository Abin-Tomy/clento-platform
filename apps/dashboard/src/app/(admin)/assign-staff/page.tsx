import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CalendarBlank, UsersThree } from '@phosphor-icons/react/ssr';
import { AssignStaffBoard } from '@/components/assign/AssignStaffBoard';
import { AssignStaffFromUrl } from '@/components/assign/AssignStaffFromUrl';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { getPageMeta } from '@/config/pages';
import { getAssignStaffData } from '@/lib/data/assign';

const meta = getPageMeta('/assign-staff');

export const metadata: Metadata = { title: meta.title };

/*
 * 06 at 1440, rail closed: 288px bookings, 674px staff and 288px location columns, 24px apart.
 * URL state: ?b= (the selected booking). Read in the browser so the page stays static.
 */
export default async function AssignStaffPage() {
  const data = await getAssignStaffData();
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
              {/* TODO(shifts): the shift planner. */}
              <Button variant="secondary" icon={CalendarBlank}>
                Shift planner
              </Button>
              {/* TODO(assign): bulk assignment is a later slice. */}
              <Button icon={UsersThree}>Bulk assign</Button>
            </>
          }
        />
      }
    >
      <Suspense fallback={<AssignStaffBoard data={data} initialId={null} />}>
        <AssignStaffFromUrl data={data} />
      </Suspense>
    </PageFrame>
  );
}
