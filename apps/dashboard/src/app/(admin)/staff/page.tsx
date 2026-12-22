import { Suspense } from 'react';
import type { Metadata } from 'next';
import { StaffFromUrl, StaffView } from '@/components/staff/StaffView';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import { getStaffData } from '@/lib/data/staff';

const meta = getPageMeta('/staff');

export const metadata: Metadata = { title: meta.title };

/*
 * Staff (15). Static: the list reads ?tab=, ?q=, ?role=, ?site=, ?page= and ?s= in the browser
 * and adds the people added in this session. The static HTML is the default list (the Suspense
 * fallback) until the URL is read.
 */
export default async function StaffPage() {
  const props = {
    meta,
    staff: await getStaffData(),
    noDataIllustration: <Illustration name="empty" height={96} />,
  };
  return (
    <Suspense fallback={<StaffView {...props} search="" />}>
      <StaffFromUrl {...props} />
    </Suspense>
  );
}
