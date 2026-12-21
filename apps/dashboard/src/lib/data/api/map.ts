import 'server-only';
import type { ApiSchemas } from '@clento/api-client';
import type { City, RolePermissions, TeamMember } from '@/types/team';
import { ASSIGNABLE_ROLES, PERMISSION_AREAS, inviteName } from '../teamRules';

/*
 * Login and roles API shapes to the dashboard's view types (route list, Dashboard mapping).
 * City ids are UUIDs here; 'hyderabad' is a city's code, which no screen uses.
 */

export function toCity(c: ApiSchemas['City']): City {
  return { id: c.id, name: c.name, status: c.status };
}

/**
 * The screen offers one city or all of them (route list, question 9), so a member with several
 * cities shows the first; an empty list (no city yet) has access ''.
 */
export function toTeamMember(m: ApiSchemas['TeamMember']): TeamMember {
  return {
    id: m.id,
    name: m.name ?? inviteName(m.email),
    email: m.email,
    role: m.role,
    access: m.allCities ? 'all' : (m.cityIds[0] ?? ''),
    ...(m.status === 'invited' ? { invited: true } : {}),
  };
}

export function toRolePermissions(rows: ApiSchemas['RolePermissionRows']): RolePermissions {
  const matrix = {} as RolePermissions;
  for (const role of ASSIGNABLE_ROLES) {
    matrix[role] = {} as RolePermissions[typeof role];
    for (const area of PERMISSION_AREAS) matrix[role][area] = rows[role][area];
  }
  return matrix;
}

/** "all" or one city id, as the API's two fields. */
export function accessToApi(access: string): { allCities: boolean; cityIds: string[] } {
  return access === 'all'
    ? { allCities: true, cityIds: [] }
    : { allCities: false, cityIds: [access] };
}
