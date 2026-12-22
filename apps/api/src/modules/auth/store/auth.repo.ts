import type {
  AdminChallenge,
  AdminCredential,
  AuditLog,
  ChallengePurpose,
  City,
  CityStatus,
  Invite,
  PasswordReset,
  PermissionArea,
  Prisma,
  RolePermission,
  Session,
  SessionGroup,
  User,
  UserRole,
  UserStatus,
} from '../../../generated/prisma/client.js';

/*
 * Every read and write of the Login and roles tables goes through AuthRepo (docs/decisions/0001:
 * a module touches only its own models). Two implementations:
 *
 * - PrismaAuthRepo (prisma-auth.repo.ts): the real one.
 * - MemoryAuthRepo (test/fakes/memory-auth.repo.ts): for the end-to-end tests that need no
 *   database. The integration tests run one contract suite against both, so the fake stays honest.
 *
 * Methods that settle a race are one conditional write and return whether they won
 * (docs/decisions/0001): rotateRefresh, consumeChallenge, useRecoveryCode, advanceTotpStep,
 * reserveChallengeAttempt, updateInvite, cancelInvite, acceptInvite, useReset.
 */

export type {
  AdminChallenge,
  AdminCredential,
  AuditLog,
  City,
  Invite,
  PasswordReset,
  RolePermission,
  Session,
  User,
};
export type { ChallengePurpose, CityStatus, PermissionArea, SessionGroup, UserRole, UserStatus };

export interface CreateUserData {
  role: UserRole;
  phone?: string | null;
  email?: string | null;
  name?: string | null;
  cityId?: string | null;
  allCities?: boolean;
}

export interface UpdateUserData {
  role?: UserRole;
  name?: string | null;
  email?: string | null;
  status?: UserStatus;
  allCities?: boolean;
  lastSignInAt?: Date;
  archivedAt?: Date;
}

export interface UpdateCredentialData {
  passwordHash?: string;
  passwordChangedAt?: Date;
  totpSecretEnc?: string | null;
  totpConfirmedAt?: Date | null;
  lastTotpStep?: number | null;
}

export interface CreateSessionData {
  userId: string;
  group: SessionGroup;
  refreshHash: string;
  remember: boolean;
  expiresAt: Date;
  userAgent?: string | null;
  ip?: string | null;
}

export interface CreateChallengeData {
  userId: string;
  tokenHash: string;
  purpose: ChallengePurpose;
  remember: boolean;
  expiresAt: Date;
}

export interface CreateInviteData {
  email: string;
  role: UserRole;
  allCities: boolean;
  cityIds: string[];
  tokenHash: string;
  invitedById: string;
  expiresAt: Date;
}

export interface UpdateInviteData {
  role?: UserRole;
  allCities?: boolean;
  cityIds?: string[];
  tokenHash?: string;
  expiresAt?: Date;
}

export interface AuditEntryData {
  actorId: string | null;
  actorRole: UserRole | null;
  action: string;
  entityType: string;
  entityId: string | null;
  changes?: Prisma.InputJsonValue;
  requestId?: string | null;
}

export interface AuditFilter {
  actorId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  /** Inclusive. */
  from?: Date;
  /** Exclusive. */
  to?: Date;
}

export type SessionWithUser = Session & { user: User };

/** Thrown by create and update methods when a unique rule is broken. */
export class UniqueViolation extends Error {
  constructor(readonly target: string) {
    super(`Unique rule broken: ${target}`);
    this.name = 'UniqueViolation';
  }
}

export interface AuthRepo {
  // Cities
  listCities(): Promise<City[]>;
  findCity(id: string): Promise<City | null>;
  findCitiesByIds(ids: string[]): Promise<City[]>;
  /** Throws UniqueViolation('code'). */
  createCity(data: { code: string; name: string; status: CityStatus }): Promise<City>;
  updateCity(id: string, data: { name?: string; status?: CityStatus }): Promise<City>;
  /** Locks the live cities' rows until the transaction ends, and returns their ids. */
  lockLiveCityIds(): Promise<string[]>;

  // Users
  findUser(id: string): Promise<User | null>;
  findUserByPhone(role: UserRole, phone: string): Promise<User | null>;
  /** An office team member who is not archived, by lower-case email. */
  findActiveAdminByEmail(email: string): Promise<User | null>;
  listActiveAdmins(): Promise<User[]>;
  /** Throws UniqueViolation('phone' | 'email'). */
  createUser(data: CreateUserData): Promise<User>;
  updateUser(id: string, data: UpdateUserData): Promise<User>;
  /** Locks the rows of the active Owners until the transaction ends, and returns their ids. */
  lockActiveOwnerIds(): Promise<string[]>;
  /** Locks this user's row until the transaction ends, so work on one person runs in turn. */
  lockUser(id: string): Promise<void>;

  // Admin sign-in data
  findCredential(userId: string): Promise<AdminCredential | null>;
  createCredential(userId: string, passwordHash: string): Promise<AdminCredential>;
  updateCredential(userId: string, data: UpdateCredentialData): Promise<void>;
  /** Moves last_totp_step forward to `step`; false when it is already there or later (replay). */
  advanceTotpStep(userId: string, step: number): Promise<boolean>;
  replaceRecoveryCodes(userId: string, codeHashes: string[]): Promise<void>;
  deleteRecoveryCodes(userId: string): Promise<void>;
  /** Marks an unused code used; false when it is unknown or used. */
  useRecoveryCode(userId: string, codeHash: string, now: Date): Promise<boolean>;

  // City access and permissions
  getCityAccess(userId: string): Promise<string[]>;
  setCityAccess(userId: string, cityIds: string[]): Promise<void>;
  listRolePermissions(): Promise<RolePermission[]>;
  setRolePermissions(
    rows: { role: UserRole; area: PermissionArea; allowed: boolean }[],
  ): Promise<void>;

  // Sessions
  createSession(data: CreateSessionData): Promise<Session>;
  findSessionWithUser(id: string): Promise<SessionWithUser | null>;
  findSessionByRefresh(refreshHash: string): Promise<Session | null>;
  findSessionByPreviousRefresh(refreshHash: string): Promise<Session | null>;
  /** Swaps the refresh hash if it is still `oldHash`; false when another refresh got there first. */
  rotateRefresh(
    id: string,
    oldHash: string,
    newHash: string,
    expiresAt: Date,
    now: Date,
  ): Promise<boolean>;
  revokeSession(id: string, reason: string, now: Date): Promise<void>;
  /** Revokes every live session of the user, except `exceptId`; returns how many. */
  revokeUserSessions(userId: string, reason: string, now: Date, exceptId?: string): Promise<number>;

  // Admin challenges
  createChallenge(data: CreateChallengeData): Promise<AdminChallenge>;
  findChallengeByHash(tokenHash: string): Promise<AdminChallenge | null>;
  /** Takes one of the challenge's attempts; false when all `max` are used. */
  reserveChallengeAttempt(id: string, max: number): Promise<boolean>;
  /** Attempts on this user's challenges created since `since`. */
  countRecentChallengeAttempts(userId: string, since: Date): Promise<number>;
  setChallengeSecret(id: string, pendingSecretEnc: string): Promise<void>;
  /** Marks the challenge used; false when it was used already. */
  consumeChallenge(id: string, now: Date): Promise<boolean>;
  /** Marks every unused challenge of the user used, so none can finish a sign-in or a set-up. */
  voidChallenges(userId: string, now: Date): Promise<void>;

  // Invites
  createInvite(data: CreateInviteData): Promise<Invite>;
  findInvite(id: string): Promise<Invite | null>;
  findInviteByHash(tokenHash: string): Promise<Invite | null>;
  /** Not accepted and not cancelled (expired ones included: they can be resent). */
  findPendingInviteByEmail(email: string): Promise<Invite | null>;
  listPendingInvites(): Promise<Invite[]>;
  /** The accepted invites of these users (for "invited on" in the team list). */
  listInvitesAcceptedBy(userIds: string[]): Promise<Invite[]>;
  /** Changes a pending invite; null when it was accepted or cancelled in the meantime. */
  updateInvite(id: string, data: UpdateInviteData): Promise<Invite | null>;
  cancelInvite(id: string, now: Date): Promise<boolean>;
  acceptInvite(id: string, userId: string, now: Date): Promise<boolean>;

  // Password resets
  createReset(userId: string, tokenHash: string, expiresAt: Date): Promise<PasswordReset>;
  findResetByHash(tokenHash: string): Promise<PasswordReset | null>;
  useReset(id: string, now: Date): Promise<boolean>;
  /** Marks every unused reset link of the user used. */
  voidResets(userId: string, now: Date): Promise<void>;

  // Audit log
  insertAudit(entry: AuditEntryData): Promise<void>;
  listAudit(
    filter: AuditFilter,
    skip: number,
    take: number,
  ): Promise<{ items: AuditLog[]; total: number }>;
}

/** AuthRepo outside a transaction, plus a way to run several calls in one. */
export abstract class AuthStore {
  abstract readonly repo: AuthRepo;
  /**
   * Runs `fn` in one database transaction: every write in it is saved, or none. `db` is the same
   * transaction for other modules' services, such as OutboxService.add().
   */
  abstract transaction<T>(
    fn: (tx: AuthRepo, db: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T>;
}
