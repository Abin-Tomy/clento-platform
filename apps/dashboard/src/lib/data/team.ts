import 'server-only';
import { cache } from 'react';
import { currentAdmin } from '@/mocks/admin';
import { cities, rolePermissions, teamMembers } from '@/mocks/team';
import type { City, RolePermissions, SettingsData, TeamMember } from '@/types/team';
import { api, authed, call } from './api/client';
import { API_AREAS, API_ROLES, toCity, toRolePermissions, toTeamMember } from './api/map';
import { apiBaseUrl } from './api/session';
import { getStoreNames } from './stores';
import { ASSIGNABLE_ROLES, PERMISSION_AREAS } from './teamRules';

/*
 * Settings (18): the team, role permissions and cities. With CLENTO_API_URL set they come from
 * the Login and roles API (docs/routes/login-and-roles.md); without it, from src/mocks, and
 * changes stay in the browser. Changes go through src/lib/data/actions/settings.ts.
 */
const cityIds = new Set(cities.map((c) => c.id));
for (const m of teamMembers) {
  if (m.access !== 'all' && !cityIds.has(m.access))
    throw new Error(`Team member ${m.id}: unknown city ${m.access}`);
}
const superAdmins = teamMembers.filter((m) => m.role === 'super-admin');
if (superAdmins.length !== 1) throw new Error('The team needs exactly one Super admin');
// The rail footer shows currentAdmin: the Super admin row must be the same person.
if (superAdmins[0].name !== currentAdmin.name)
  throw new Error(`Super admin ${superAdmins[0].name} is not the signed-in ${currentAdmin.name}`);

/** The API's largest page: the team is small, so this is usually one call. */
const TEAM_PAGE_SIZE = 100;

export async function getTeam(): Promise<TeamMember[]> {
  if (!apiBaseUrl()) return teamMembers;
  const members: TeamMember[] = [];
  for (let page = 1; ; page++) {
    const res = await call(
      api().GET('/v1/admin/team', {
        ...(await authed()),
        params: { query: { page, pageSize: TEAM_PAGE_SIZE } },
      }),
    );
    members.push(...res.items.map(toTeamMember));
    if (res.items.length === 0 || members.length >= res.total) return members;
  }
}

export async function getRolePermissions(): Promise<RolePermissions> {
  if (!apiBaseUrl()) return rolePermissions;
  const res = await call(api().GET('/v1/admin/roles/permissions', await authed()));
  return toRolePermissions(res.roles);
}

/** Every city, live or planned. Cached per request: the shell and Settings both need it. */
export const getCities = cache(async (): Promise<City[]> => {
  if (!apiBaseUrl()) return cities;
  const res = await call(api().GET('/v1/admin/cities', await authed()));
  return res.items.map(toCity);
});

/** Everything Settings shows, except who is looking (the page adds that from the account). */
export async function getSettingsData(): Promise<Omit<SettingsData, 'managesOwners'>> {
  const [team, permissions, list, stores] = await Promise.all([
    getTeam(),
    getRolePermissions(),
    getCities(),
    getStoreNames(),
  ]);
  const live = apiBaseUrl() !== null;
  return {
    team,
    permissions,
    cities: list,
    roles: live ? API_ROLES : ASSIGNABLE_ROLES,
    areas: live ? API_AREAS : PERMISSION_AREAS,
    // Which store a manager runs is not in the API yet.
    stores: live ? [] : stores,
  };
}
