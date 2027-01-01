import type {
  AssignableRole,
  City,
  PermissionArea,
  RolePermissions,
  TeamAccess,
  TeamMember,
  TeamRole,
} from '@/types/team';

/* Labels and rules for the Settings screen (18). Pure, so client components can use them. */

export const SETTINGS_TABS = [
  'team',
  'cities',
  'invoices',
  'payments',
  'notifications',
  'security',
  'general',
] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];

export const SETTINGS_TAB_LABELS: Record<SettingsTab, string> = {
  team: 'Team and roles',
  cities: 'Cities',
  invoices: 'Invoices and GST',
  payments: 'Payments',
  notifications: 'Notifications',
  security: 'Security',
  general: 'General',
};

/** One line per tab that has no design yet: what will live there. */
export const SETTINGS_TAB_PLANS: Record<Exclude<SettingsTab, 'team' | 'cities'>, string> = {
  invoices: 'Invoice numbering, GST details and the terms printed on every invoice.',
  payments: 'Payment methods customers can use and where payouts are settled.',
  notifications: 'Which events send an email or app alert, and to whom.',
  security: 'Sign-in rules, two-step verification and active sessions.',
  general: 'Company name, logo, address and working hours.',
};

export const ROLE_LABELS: Record<TeamRole, string> = {
  'super-admin': 'Super admin',
  owner: 'Main admin',
  operations: 'Operations',
  inventory: 'Inventory manager',
  store: 'Store manager',
  sales: 'Sales',
  calls: 'Calls',
  finance: 'Finance',
};

/** Matrix column headers, shortened. */
export const ROLE_COLUMN_LABELS: Record<AssignableRole, string> = {
  owner: 'Main admin',
  operations: 'Operations',
  inventory: 'Inventory',
  store: 'Store',
  sales: 'Sales',
  calls: 'Calls',
  finance: 'Finance',
};

export const ASSIGNABLE_ROLES: readonly AssignableRole[] = [
  'owner',
  'operations',
  'inventory',
  'store',
  'sales',
  'calls',
  'finance',
];

export const PERMISSION_AREAS: readonly PermissionArea[] = [
  'orders',
  'discounts',
  'products',
  'inventory',
  'stores',
  'bookings',
  'customers',
  'customer-sales',
  'customer-calls',
  'customer-work',
  'staff',
  'contracts',
  'complaints',
  'finance',
  'settings',
];

export const PERMISSION_AREA_LABELS: Record<PermissionArea, string> = {
  orders: 'Orders',
  discounts: 'Discounts',
  products: 'Products',
  inventory: 'Inventory and vendors',
  stores: 'Stores',
  bookings: 'Bookings',
  customers: 'Customers',
  'customer-sales': 'Customers: sales',
  'customer-calls': 'Customers: calls',
  'customer-work': 'Customers: cleaning work',
  staff: 'Staff',
  contracts: 'Contracts',
  complaints: 'Complaints',
  finance: 'Finance',
  settings: 'Settings',
};

/** What each role is for, under the role select. */
export const ROLE_HINTS: Record<AssignableRole, string> = {
  owner: 'Runs everything, and gives roles to the team.',
  operations: 'Bookings, staff, customers and orders.',
  inventory: 'Products, warehouse stock, vendors and every store’s stock.',
  store: 'One store: its stock, scanning products in and asking for more.',
  sales: 'Customers’ sales side only: suggestions, orders, bookings and discounts.',
  calls: 'Customers’ contact side only: calling them and their complaints.',
  finance: 'Invoices, payments and reports.',
};

/** The parts of the customer pages: nothing without Customers itself. */
export const CUSTOMER_PARTS: readonly PermissionArea[] = [
  'customer-sales',
  'customer-calls',
  'customer-work',
];

/** Whether a role may use an area with this matrix. */
export const allows = (matrix: RolePermissions, role: AssignableRole, area: PermissionArea) =>
  matrix[role][area] && (!CUSTOMER_PARTS.includes(area) || matrix[role].customers);

/** Cells nobody may change: the Main admin always keeps Settings, or nobody could manage roles. */
export const isLockedPermission = (role: AssignableRole, area: PermissionArea) =>
  role === 'owner' && area === 'settings';

export function accessLabel(access: TeamAccess, cities: City[]): string {
  if (access === 'all') return 'All cities';
  if (access === '') return 'No city yet';
  return cities.find((c) => c.id === access)?.name ?? access;
}

export const EMAIL_MAX = 254;
// Deliberately simple: something@something.tld, no spaces. The real check is the invite email.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Inline error for the invite email, or null when it can be sent. */
export function inviteEmailError(raw: string, team: TeamMember[]): string | null {
  const email = raw.trim();
  if (!email) return 'Enter an email address.';
  if (email.length > EMAIL_MAX || !EMAIL_PATTERN.test(email))
    return 'Enter a valid email address, like name@company.in.';
  const lower = email.toLowerCase();
  const existing = team.find((m) => m.email.toLowerCase() === lower);
  if (existing)
    return existing.invited
      ? `${email} has already been invited.`
      : `${existing.name} already uses this email.`;
  return null;
}

/**
 * Only the Super admin and the Main admins (role owner) give roles: inviting, changing a role,
 * removing someone and editing permissions. The API still lets other roles with Settings manage
 * everyone but Owners; docs/routes/login-and-roles.md has the change to agree on.
 */
export const managesOwners = (role: TeamRole) => role === 'super-admin' || role === 'owner';
export const OWNERS_ONLY = 'Only the Super admin or a Main admin can do this.';

/** Why a member cannot be removed, or null if they can. */
export function removeBlockedReason(member: TeamMember, team: TeamMember[]): string | null {
  if (member.role === 'super-admin') return 'The Super admin cannot be removed.';
  if (member.role === 'owner' && team.filter((m) => m.role === 'owner').length === 1)
    return 'The last Main admin cannot be removed. Make someone else Main admin first.';
  return null;
}

/** Why a member's role cannot be changed at all, or null if it can. */
export function changeRoleBlockedReason(member: TeamMember): string | null {
  return member.role === 'super-admin' ? 'The Super admin role cannot be changed.' : null;
}

/** Error for a chosen new role, e.g. moving the last Main admin to another role. */
export function newRoleError(
  member: TeamMember,
  role: AssignableRole,
  team: TeamMember[],
): string | null {
  if (member.role === 'owner' && role !== 'owner') {
    const owners = team.filter((m) => m.role === 'owner').length;
    if (owners === 1)
      return 'The team needs at least one Main admin. Make someone else Main admin first.';
  }
  return null;
}

/** Name shown for an invite until the person signs in: the part of the email before the @. */
export const inviteName = (email: string) => email.trim().split('@')[0];

/** A Store manager runs one store, so the role needs one. */
export const storeError = (role: AssignableRole, storeId: string) =>
  role === 'store' && !storeId ? 'Choose the store they run.' : null;

/** The areas a member may open with this matrix. The Super admin sits outside it. */
export function permissionsOf(member: TeamMember, matrix: RolePermissions): PermissionArea[] {
  const { role } = member;
  return role === 'super-admin'
    ? [...PERMISSION_AREAS]
    : PERMISSION_AREAS.filter((area) => allows(matrix, role, area));
}
