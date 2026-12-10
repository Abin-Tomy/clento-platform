'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { AccountData, CurrentUser } from '@/types/account';
import type { City } from '@/types/team';
import { useSession } from './SessionProvider';

/*
 * The mock sign in: who is signed in and the current city, held in memory for the session.
 * The rail profile, the topbar avatar, the city switcher, the rail city pill and the Settings
 * cities list read it. Only live cities (or All cities) can be chosen.
 * TODO(auth): replace with the real session once sign in exists.
 */

/** A city id, or 'all' for every live city. */
export type CityChoice = string;

interface AccountValue {
  /** null once signed out (until the login page takes over). */
  user: CurrentUser | null;
  cities: City[];
  cityId: CityChoice;
  /** "Hyderabad", or "All cities". */
  cityLabel: string;
  setCity: (id: CityChoice) => void;
  clear: () => void;
}

const AccountContext = createContext<AccountValue | null>(null);

export function AccountProvider({
  account,
  children,
}: {
  account: AccountData;
  children: ReactNode;
}) {
  const [user, setUser] = useState<CurrentUser | null>(account.user);
  const [cityId, setCityId] = useState<CityChoice>(account.cityId);
  const { cities } = account;

  const setCity = useCallback(
    (id: CityChoice) => {
      if (id === 'all' || cities.some((c) => c.id === id && c.status === 'live')) setCityId(id);
    },
    [cities],
  );

  const value = useMemo<AccountValue>(
    () => ({
      user,
      cities,
      cityId,
      cityLabel:
        cityId === 'all' ? 'All cities' : (cities.find((c) => c.id === cityId)?.name ?? ''),
      setCity,
      clear: () => {
        setUser(null);
        setCityId(account.cityId);
      },
    }),
    [user, cities, cityId, setCity, account.cityId],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountValue {
  const value = useContext(AccountContext);
  if (!value) throw new Error('useAccount must be used inside AccountProvider (admin layout)');
  return value;
}

/** Signs out: forgets the user and this session's changes, then opens the login page. */
export function useSignOut(): () => void {
  const router = useRouter();
  const account = useAccount();
  const session = useSession();
  return () => {
    account.clear();
    session.clear();
    router.push('/login');
  };
}
