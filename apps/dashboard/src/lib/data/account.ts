import 'server-only';
import { cache } from 'react';
import { currentAdmin } from '@/mocks/admin';
import type { AccountData, CurrentUser } from '@/types/account';
import { api, authed, call } from './api/client';
import { toPermissions } from './api/map';
import { apiBaseUrl } from './api/session';
import { getCities } from './team';
import { PERMISSION_AREAS, ROLE_LABELS, managesOwners } from './teamRules';

/*
 * The signed-in admin, their cities and permissions, for the shell (rail profile, topbar avatar,
 * city switcher, which menu items show). From GET /v1/admin/me with CLENTO_API_URL set; the mock
 * Super admin otherwise. Cached per request: the admin layout and pages both read it.
 */
export const getAccount = cache(async (): Promise<AccountData> => {
  const all = await getCities();
  if (!apiBaseUrl()) {
    const live = all.find((c) => c.status === 'live');
    if (!live) throw new Error('At least one city must be live');
    return {
      user: shellUser(currentAdmin.name, currentAdmin.role),
      cities: all,
      cityId: live.id,
      permissions: [...PERMISSION_AREAS],
      role: 'super-admin',
      storeId: null,
      managesOwners: true,
      canViewAs: true,
    };
  }

  const me = await call(api().GET('/v1/admin/me', await authed()));
  const cities = me.allCities ? all : all.filter((c) => me.cityIds.includes(c.id));
  const start = cities.find((c) => c.status === 'live') ?? cities[0];
  return {
    user: shellUser(me.name ?? me.email ?? 'Admin', ROLE_LABELS[me.role]),
    cities,
    cityId: start?.id ?? 'all',
    permissions: toPermissions(me.permissions),
    role: me.role,
    // The API does not keep a Store manager's store yet (docs/routes/login-and-roles.md).
    storeId: null,
    managesOwners: managesOwners(me.role),
    canViewAs: false,
  };
});

function shellUser(name: string, role: string): CurrentUser {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return { name, role, initials };
}
