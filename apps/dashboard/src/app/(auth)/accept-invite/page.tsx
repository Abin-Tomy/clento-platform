import type { Metadata } from 'next';
import { AcceptInviteForm } from '@/components/auth/AcceptInviteForm';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { getInvite } from '@/lib/data/invites';

export const metadata: Metadata = { title: 'Join Clento' };

/** Opened from the invite email: /accept-invite?token=… (apps/api invite.service.ts). */
export default async function AcceptInvitePage({ searchParams }: PageProps<'/accept-invite'>) {
  const { token: raw } = await searchParams;
  const token = typeof raw === 'string' ? raw : '';
  const invite = await getInvite(token);
  return (
    <AuthScreen
      title="Join Clento"
      subtitle="Set your name and password, then set up two-step sign-in."
    >
      <AcceptInviteForm key={token} token={token} invite={invite} />
    </AuthScreen>
  );
}
