import type { Metadata } from 'next';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm';

export const metadata: Metadata = { title: 'Forgot password' };

export default function ForgotPasswordPage() {
  return (
    <AuthScreen
      title="Forgot password"
      subtitle="Enter your work email and we will send you a link to choose a new password."
    >
      <ForgotPasswordForm />
    </AuthScreen>
  );
}
