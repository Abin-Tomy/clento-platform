import type { Metadata } from 'next';
import { NotFoundView } from '@/components/layout/NotFoundView';
import { StaffProfileView } from '@/components/staff/StaffProfileView';
import { Illustration } from '@/components/ui/Illustration';
import { isOnLiveMap } from '@/lib/data/live';
import { getStaffProfile, getStaffProfileIds } from '@/lib/data/staffProfiles';

/** Every stored person is prerendered; one added in this session is looked up in the browser. */
export async function generateStaticParams() {
  return (await getStaffProfileIds()).map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<'/staff/[id]'>): Promise<Metadata> {
  const profile = await getStaffProfile((await params).id);
  return { title: profile?.person.name ?? 'Staff' };
}

export default async function StaffProfilePage({ params }: PageProps<'/staff/[id]'>) {
  const { id } = await params;
  return (
    <StaffProfileView
      key={id}
      id={id}
      profile={await getStaffProfile(id)}
      onLiveMap={await isOnLiveMap(id)}
      notFound={<NotFoundView illustration={<Illustration name="empty" height={120} />} />}
    />
  );
}
