import 'server-only';
import { currentAdmin } from '@/mocks/admin';
import { cities, rolePermissions, teamMembers } from '@/mocks/team';
import type { City, RolePermissions, SettingsData, TeamMember } from '@/types/team';

/*
 * Settings (18). Changes on the screen stay in the browser: nothing is written back here.
 * Each member's access is "all" or a city id from the cities list.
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

export async function getTeam(): Promise<TeamMember[]> {
  return teamMembers;
}

export async function getRolePermissions(): Promise<RolePermissions> {
  return rolePermissions;
}

export async function getCities(): Promise<City[]> {
  return cities;
}

export async function getSettingsData(): Promise<SettingsData> {
  const [team, permissions, list] = await Promise.all([
    getTeam(),
    getRolePermissions(),
    getCities(),
  ]);
  return { team, permissions, cities: list };
}
