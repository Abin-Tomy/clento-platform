import 'server-only';
import type { ApiSchemas } from '@clento/api-client';
import type {
  AssignableRole,
  City,
  PermissionArea,
  RolePermissions,
  TeamMember,
} from '@/types/team';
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

type ApiRows = ApiSchemas['RolePermissionRows'];
export type ApiRole = AssignableRole & keyof ApiRows;
export type ApiArea = PermissionArea & keyof ApiRows[ApiRole];

/*
 * The API does not have the Inventory manager, Sales and Calls roles, or the Stores, Discounts and
 * customer page areas yet (docs/routes/login-and-roles.md, Proposed changes). Until it does,
 * Settings offers what the API has, Stores follows Inventory, Discounts follows Products and the
 * parts of the customer pages follow Customers.
 */
export const API_ROLES: readonly ApiRole[] = ['owner', 'operations', 'store', 'finance'];
export const API_AREAS: readonly ApiArea[] = [
  'orders',
  'products',
  'inventory',
  'bookings',
  'customers',
  'staff',
  'contracts',
  'complaints',
  'finance',
  'settings',
];
const FOLLOWS: Partial<Record<PermissionArea, ApiArea>> = {
  stores: 'inventory',
  discounts: 'products',
  'customer-sales': 'customers',
  'customer-calls': 'customers',
  'customer-work': 'customers',
};

export const isApiRole = (role: AssignableRole): role is ApiRole =>
  (API_ROLES as readonly string[]).includes(role);

/** The areas the API allows, with the ones that follow them. */
export function toPermissions(areas: readonly ApiArea[]): PermissionArea[] {
  return PERMISSION_AREAS.filter((area) =>
    (areas as readonly PermissionArea[]).includes(FOLLOWS[area] ?? area),
  );
}

export function toRolePermissions(rows: ApiRows): RolePermissions {
  const matrix = {} as RolePermissions;
  for (const role of ASSIGNABLE_ROLES) {
    const open = isApiRole(role) ? toPermissions(API_AREAS.filter((a) => rows[role][a])) : [];
    matrix[role] = {} as RolePermissions[typeof role];
    for (const area of PERMISSION_AREAS) matrix[role][area] = open.includes(area);
  }
  return matrix;
}

/** "all" or one city id, as the API's two fields. */
export function accessToApi(access: string): { allCities: boolean; cityIds: string[] } {
  return access === 'all'
    ? { allCities: true, cityIds: [] }
    : { allCities: false, cityIds: [access] };
}
