import type { Metadata } from 'next';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { LoginForm } from '@/components/auth/LoginForm';

export const metadata: Metadata = { title: 'Sign in' };

/**
 * Sign in (20). ?next= is where to go afterwards (the proxy sets it when it sends someone here);
 * ?reason=expired says the session ended.
 */
export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const params = await searchParams;
  const next = typeof params.next === 'string' ? params.next : undefined;
  const expired = params.reason === 'expired';
  return (
    <AuthScreen title="Welcome back" subtitle="Sign in to manage bookings, orders and crews.">
      <LoginForm next={next} expired={expired} />
    </AuthScreen>
  );
}
