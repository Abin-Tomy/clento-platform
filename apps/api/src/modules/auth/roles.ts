import type { Group, PermissionArea, Role } from '../../common/auth/auth.types.js';
import type {
  ChallengePurpose,
  PermissionArea as DbArea,
  SessionGroup,
  UserRole,
} from './store/auth.repo.js';

/*
 * The API spells roles as the route list does ('super-admin'); Prisma's enum keys cannot have a
 * hyphen ('superAdmin'). The database stores the API spelling (@map). These are the only places
 * the two meet.
 */

const TO_API: Record<UserRole, Role> = {
  customer: 'customer',
  staff: 'staff',
  superAdmin: 'super-admin',
  owner: 'owner',
  operations: 'operations',
  store: 'store',
  finance: 'finance',
};

const TO_DB = Object.fromEntries(Object.entries(TO_API).map(([db, api]) => [api, db])) as Record<
  Role,
  UserRole
>;

export function toApiRole(role: UserRole): Role {
  return TO_API[role];
}

export function toDbRole(role: Role): UserRole {
  return TO_DB[role];
}

export function toDbGroup(group: Group): SessionGroup {
  return group;
}

export function toDbArea(area: PermissionArea): DbArea {
  return area;
}

export function toApiChallenge(purpose: ChallengePurpose): 'totp' | 'totp-setup' {
  return purpose === 'totpSetup' ? 'totp-setup' : 'totp';
}
