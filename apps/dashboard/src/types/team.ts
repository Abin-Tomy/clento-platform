/** Sign-in roles (18-settings). Super admin is the account owner and sits outside the matrix. */
export type TeamRole = 'super-admin' | 'owner' | 'operations' | 'store' | 'finance';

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
  /** Invited, not signed in yet. */
  invited?: boolean;
}

/** Dashboard areas a role can be allowed into, in matrix order. */
export type PermissionArea =
  | 'orders'
  | 'products'
  | 'inventory'
  | 'bookings'
  | 'customers'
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
  /** The Super admin and Owners: may manage Owners and change role permissions. */
  managesOwners: boolean;
}
