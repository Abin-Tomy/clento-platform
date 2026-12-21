import type { Metadata } from 'next';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm';

export const metadata: Metadata = { title: 'Choose a new password' };

/** Opened from the reset email: /reset-password?token=… (apps/api password-reset.service.ts). */
export default async function ResetPasswordPage({ searchParams }: PageProps<'/reset-password'>) {
  const { token } = await searchParams;
  return (
    <AuthScreen
      title="New password"
      subtitle="Choose a new password. Your next sign-in still asks for your authenticator code."
    >
      <ResetPasswordForm token={typeof token === 'string' ? token : ''} />
    </AuthScreen>
  );
}
