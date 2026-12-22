import type {
  AssignableRole,
  City,
  PermissionArea,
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
  owner: 'Owner',
  operations: 'Operations',
  store: 'Store manager',
  finance: 'Finance',
};

/** Matrix column headers (18 shortens Store manager to Store). */
export const ROLE_COLUMN_LABELS: Record<AssignableRole, string> = {
  owner: 'Owner',
  operations: 'Operations',
  store: 'Store',
  finance: 'Finance',
};

export const ASSIGNABLE_ROLES: readonly AssignableRole[] = [
  'owner',
  'operations',
  'store',
  'finance',
];

export const PERMISSION_AREAS: readonly PermissionArea[] = [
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

export const PERMISSION_AREA_LABELS: Record<PermissionArea, string> = {
  orders: 'Orders',
  products: 'Products',
  inventory: 'Inventory',
  bookings: 'Bookings',
  customers: 'Customers',
  staff: 'Staff',
  contracts: 'Contracts',
  complaints: 'Complaints',
  finance: 'Finance',
  settings: 'Settings',
};

/** Cells nobody may change: the Owner always keeps Settings, or nobody could manage roles. */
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
 * Only the Super admin and Owners manage Owners and permissions (route list, question 12). The
 * API refuses it too.
 */
export const managesOwners = (role: TeamRole) => role === 'super-admin' || role === 'owner';
export const OWNERS_ONLY = 'Only an Owner can do this.';

/** The roles this person may give in an invite or a role change. */
export const rolesToGive = (canManageOwners: boolean) =>
  canManageOwners ? ASSIGNABLE_ROLES : ASSIGNABLE_ROLES.filter((r) => r !== 'owner');

/** Why a member cannot be removed, or null if they can. */
export function removeBlockedReason(member: TeamMember, team: TeamMember[]): string | null {
  if (member.role === 'super-admin') return 'The Super admin cannot be removed.';
  if (member.role === 'owner' && team.filter((m) => m.role === 'owner').length === 1)
    return 'The last Owner cannot be removed. Make someone else Owner first.';
  return null;
}

/** Why a member's role cannot be changed at all, or null if it can. */
export function changeRoleBlockedReason(member: TeamMember): string | null {
  return member.role === 'super-admin' ? 'The Super admin role cannot be changed.' : null;
}

/** Error for a chosen new role, e.g. moving the last Owner to another role. */
export function newRoleError(
  member: TeamMember,
  role: AssignableRole,
  team: TeamMember[],
): string | null {
  if (member.role === 'owner' && role !== 'owner') {
    const owners = team.filter((m) => m.role === 'owner').length;
    if (owners === 1) return 'The team needs at least one Owner. Make someone else Owner first.';
  }
  return null;
}

/** Name shown for an invite until the person signs in: the part of the email before the @. */
export const inviteName = (email: string) => email.trim().split('@')[0];
