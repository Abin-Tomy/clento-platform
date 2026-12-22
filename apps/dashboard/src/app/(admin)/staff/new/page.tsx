import type { Metadata } from 'next';
import { StaffForm } from '@/components/staff/StaffForm';
import { getPageMeta } from '@/config/pages';
import { getStaffData } from '@/lib/data/staff';

const meta = getPageMeta('/staff/new');

export const metadata: Metadata = { title: meta.title };

/** Add staff. Static; saving keeps the person for the session only. */
export default async function AddStaffPage() {
  const staff = await getStaffData();
  return (
    <StaffForm
      meta={meta}
      staff={staff.map(({ id, code, name, phone }) => ({ id, code, name, phone }))}
    />
  );
}
