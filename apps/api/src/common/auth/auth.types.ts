/*
 * Who is calling, as every module sees it (docs/routes/login-and-roles.md). The values are the
 * API's spelling ('super-admin'), never the Prisma enum keys.
 */

export const ROLES = [
  'customer',
  'staff',
  'super-admin',
  'owner',
  'operations',
  'store',
  'finance',
] as const;
export type Role = (typeof ROLES)[number];

/** Office team roles. */
export const ADMIN_ROLES = ['super-admin', 'owner', 'operations', 'store', 'finance'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

/** Roles the permissions matrix holds and an invite can give: never the Super admin. */
export const ASSIGNABLE_ROLES = ['owner', 'operations', 'store', 'finance'] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

/** The three route groups. A token works only in the group that issued it. */
export const GROUPS = ['admin', 'customer', 'staff'] as const;
export type Group = (typeof GROUPS)[number];

/** The fixed list of permission areas, in the order of the Settings matrix. */
export const PERMISSION_AREAS = [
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
] as const;
export type PermissionArea = (typeof PERMISSION_AREAS)[number];

export function isAdminRole(role: Role): role is AdminRole {
  return (ADMIN_ROLES as readonly string[]).includes(role);
}

export function groupOfRole(role: Role): Group {
  if (role === 'customer') return 'customer';
  if (role === 'staff') return 'staff';
  return 'admin';
}

interface CallerBase {
  /** User id. */
  id: string;
  role: Role;
  group: Group;
  /** The session this request belongs to. */
  sessionId: string;
}

export interface CustomerCaller extends CallerBase {
  role: 'customer';
  group: 'customer';
}

export interface StaffCaller extends CallerBase {
  role: 'staff';
  group: 'staff';
}

export interface AdminCaller extends CallerBase {
  role: AdminRole;
  group: 'admin';
  /** What this person may use now: every area for the Super admin. */
  permissions: PermissionArea[];
  allCities: boolean;
  /** Empty when allCities is true. */
  cityIds: string[];
}

/** Put on the request by AuthGuard; read with @CurrentUser(). */
export type Caller = CustomerCaller | StaffCaller | AdminCaller;
