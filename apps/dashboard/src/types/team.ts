/** Sign-in roles (18-settings). Super admin is the account owner and sits outside the matrix. */
export type TeamRole =
  'super-admin' | 'owner' | 'operations' | 'inventory' | 'store' | 'sales' | 'calls' | 'finance';

/** Roles the permissions matrix and the role selects offer (one Super admin, never assignable). */
export type AssignableRole = Exclude<TeamRole, 'super-admin'>;

/** "all" or a city id. */
export type TeamAccess = 'all' | string;

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  access: TeamAccess;
  /** Store managers: the one store they run. They see no other. */
  storeId?: string;
  /** Invited, not signed in yet. */
  invited?: boolean;
}

/**
 * Dashboard areas a role can be allowed into, in matrix order. The three customer-* ones are the
 * parts of the customer pages, and need customers: sales (suggestions, orders, money, stock
 * requests), calls (phone, calling, complaints) and work (property, tasks, team, reports).
 */
export type PermissionArea =
  | 'orders'
  | 'discounts'
  | 'products'
  | 'inventory'
  | 'stores'
  | 'bookings'
  | 'customers'
  | 'customer-sales'
  | 'customer-calls'
  | 'customer-work'
  | 'staff'
  | 'contracts'
  | 'complaints'
  | 'finance'
  | 'settings';

/** Which areas each assignable role may use. */
export type RolePermissions = Record<AssignableRole, Record<PermissionArea, boolean>>;

export type CityStatus = 'live' | 'planned';

export interface City {
  id: string;
  name: string;
  status: CityStatus;
}

export interface SettingsData {
  team: TeamMember[];
  permissions: RolePermissions;
  cities: City[];
  /** Roles that can be given, and the areas of the matrix (fewer with the API: see api/map.ts). */
  roles: readonly AssignableRole[];
  areas: readonly PermissionArea[];
  /** For the Store manager role. */
  stores: { id: string; name: string }[];
  /** The Super admin and the Main admins (owner): may give roles and change permissions. */
  managesOwners: boolean;
}
