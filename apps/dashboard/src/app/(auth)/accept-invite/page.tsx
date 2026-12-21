import type { Metadata } from 'next';
import Link from 'next/link';
import { AcceptInviteForm } from '@/components/auth/AcceptInviteForm';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { FormNotice } from '@/components/auth/FormNotice';
import { cn } from '@/lib/cn';
import { getInvite } from '@/lib/data/invites';
import { FOCUS_RING } from '@/lib/ui';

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
      {invite ? (
        <AcceptInviteForm token={token} invite={invite} />
      ) : (
        <div>
          <FormNotice>
            This invite has expired, was cancelled or was already used. Ask an Owner to send a new
            one.
          </FormNotice>
          <Link
            href="/login"
            className={cn('rounded-full text-xs text-lavender hover:underline', FOCUS_RING)}
          >
            Go to sign in
          </Link>
        </div>
      )}
    </AuthScreen>
  );
}
