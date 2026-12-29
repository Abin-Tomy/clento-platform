'use client';

import { useAccount } from '@/components/session/AccountProvider';

/** The signed-in admin's initials, top right. */
export function TopbarAvatar() {
  const { user } = useAccount();
  return (
    <span
      role="img"
      aria-label={user?.name ?? 'Signed out'}
      className="grid size-10 place-items-center rounded-full bg-ink text-[13px] font-bold text-on-ink phone:hidden"
    >
      {user?.initials ?? ''}
    </span>
  );
}
