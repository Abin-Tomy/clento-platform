'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { signOut } from '@/lib/data/actions/auth';
import type { AccountData, CurrentUser } from '@/types/account';
import type { City, PermissionArea, RolePermissions, TeamMember, TeamRole } from '@/types/team';
import { homeOf } from '@/config/nav';
import { ROLE_LABELS, managesOwners, permissionsOf } from '@/lib/data/teamRules';
import { initialsOf } from '@/components/ui/Avatar';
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
  role: TeamRole;
  /** Where the logo and sign-in lead: Overview, or a Store manager's own store. */
  home: { href: string; label: string };
  /** The one store a Store manager runs; null: every store. */
  storeId: string | null;
  /** May give roles and change permissions (Super admin and Main admin). */
  managesOwners: boolean;
  /** The team member whose view is shown (Settings, View as this person); null: one's own. */
  viewAs: TeamMember | null;
  canViewAs: boolean;
  /** Shows the dashboard as this member sees it, with these role permissions. null: back. */
  setViewAs: (member: TeamMember | null, matrix?: RolePermissions) => void;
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
  const [viewing, setViewing] = useState<{
    member: TeamMember;
    permissions: PermissionArea[];
  } | null>(null);

  const setCity = useCallback(
    (id: CityChoice) => {
      if (id === 'all' || cities.some((c) => c.id === id && c.status === 'live')) setCityId(id);
    },
    [cities],
  );

  const setViewAs = useCallback((member: TeamMember | null, matrix?: RolePermissions) => {
    setViewing(member && matrix ? { member, permissions: permissionsOf(member, matrix) } : null);
  }, []);

  const value = useMemo<AccountValue>(
    () => ({
      ...(viewing
        ? {
            user: {
              name: viewing.member.name,
              role: ROLE_LABELS[viewing.member.role],
              initials: initialsOf(viewing.member.name),
            },
            permissions: viewing.permissions,
            role: viewing.member.role,
            home: homeOf(viewing.member.role),
            storeId: viewing.member.storeId ?? null,
            managesOwners: managesOwners(viewing.member.role),
          }
        : {
            user,
            permissions: account.permissions,
            role: account.role,
            home: homeOf(account.role),
            storeId: account.storeId,
            managesOwners: account.managesOwners,
          }),
      viewAs: viewing?.member ?? null,
      canViewAs: account.canViewAs,
      setViewAs,
      cities,
      cityId,
      cityLabel:
        cityId === 'all' ? 'All cities' : (cities.find((c) => c.id === cityId)?.name ?? ''),
      setCity,
      clear: () => {
        setUser(null);
        setViewing(null);
        setCityId(account.cityId);
      },
    }),
    [user, viewing, account, setViewAs, cities, cityId, setCity],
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
