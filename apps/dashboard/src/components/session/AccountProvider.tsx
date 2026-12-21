'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { signOut } from '@/lib/data/actions/auth';
import type { AccountData, CurrentUser } from '@/types/account';
import type { City, PermissionArea } from '@/types/team';
import { clearBackGuard } from './backGuardMarker';
import { useSession } from './SessionProvider';

/*
 * Who is signed in (GET /v1/admin/me through src/lib/data/account.ts, or the mock Super admin),
 * the areas they may open and the current city, held in memory for the session. The rail
 * profile and menu, the topbar avatar, the city switcher, the rail city pill and the Settings
 * cities list read it. Only live cities (or All cities) can be chosen.
 */

/** A city id, or 'all' for every live city. */
export type CityChoice = string;

interface AccountValue {
  /** null once signed out (until the login page takes over). */
  user: CurrentUser | null;
  /** The areas this admin may open; the rail hides the rest. */
  permissions: PermissionArea[];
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
  const { cities, permissions } = account;

  const setCity = useCallback(
    (id: CityChoice) => {
      if (id === 'all' || cities.some((c) => c.id === id && c.status === 'live')) setCityId(id);
    },
    [cities],
  );

  const value = useMemo<AccountValue>(
    () => ({
      user,
      permissions,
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
    [user, permissions, cities, cityId, setCity, account.cityId],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountValue {
  const value = useContext(AccountContext);
  if (!value) throw new Error('useAccount must be used inside AccountProvider (admin layout)');
  return value;
}

/**
 * Signs out: ends the session at the API and clears its cookies (the server action, which then
 * opens the login page), and forgets this session's changes in the browser.
 */
export function useSignOut(): () => void {
  const account = useAccount();
  const session = useSession();
  return () => {
    account.clear();
    session.clear();
    clearBackGuard();
    void signOut();
  };
}
