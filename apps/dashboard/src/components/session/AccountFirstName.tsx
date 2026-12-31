'use client';

import { greetingName } from '@/lib/greeting';
import { useAccount } from './AccountProvider';

/** The first name of whoever is signed in, or of the person Settings shows the dashboard as. */
export function AccountFirstName({ fallback }: { fallback: string }) {
  const { user } = useAccount();
  return user ? greetingName(user.name) : fallback;
}
