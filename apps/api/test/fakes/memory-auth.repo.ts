import { randomUUID } from 'node:crypto';
import {
  type AdminChallenge,
  type AdminCredential,
  type AuditEntryData,
  type AuditFilter,
  type AuditLog,
  type AuthRepo,
  AuthStore,
  type City,
  type CityStatus,
  type CreateChallengeData,
  type CreateInviteData,
  type CreateSessionData,
  type CreateUserData,
  type Invite,
  type PasswordReset,
  type PermissionArea,
  type RolePermission,
  type Session,
  type SessionWithUser,
  UniqueViolation,
  type UpdateCredentialData,
  type UpdateInviteData,
  type UpdateUserData,
  type User,
  type UserRole,
} from '../../src/modules/auth/store/auth.repo.js';
import type { Prisma } from '../../src/generated/prisma/client.js';
import type { OutboxEvent } from '../../src/outbox/outbox.handler.js';
import type { FakeClock } from './fake-clock.js';

/*
 * AuthRepo in memory, for end-to-end tests without PostgreSQL. It keeps the same unique rules as
 * the migration, and a transaction that throws leaves nothing behind. It does not lock: races are
 * tested against the real database (test/integration).
 */

interface Tables {
  cities: City[];
  users: User[];
  credentials: AdminCredential[];
  recoveryCodes: { id: string; userId: string; codeHash: string; usedAt: Date | null }[];
  cityAccess: { userId: string; cityId: string }[];
  permissions: RolePermission[];
  sessions: Session[];
  challenges: AdminChallenge[];
  invites: Invite[];
  resets: PasswordReset[];
  audit: AuditLog[];
  /** Outbox events, oldest first, until the test sends them. */
  events: OutboxEvent[];
}

const ADMIN_ROLES: UserRole[] = ['superAdmin', 'owner', 'operations', 'store', 'finance'];

export const DEFAULT_MATRIX: Record<string, Record<PermissionArea, boolean>> = {
  owner: {
    orders: false,
    products: true,
    inventory: true,
    bookings: true,
    customers: true,
    staff: true,
    contracts: true,
    complaints: true,
    finance: true,
    settings: true,
  },
  operations: {
    orders: true,
    products: true,
    inventory: true,
    bookings: true,
    customers: true,
    staff: true,
    contracts: true,
    complaints: true,
    finance: false,
    settings: false,
  },
  store: {
    orders: true,
    products: true,
    inventory: true,
    bookings: false,
    customers: false,
    staff: false,
    contracts: false,
    complaints: true,
    finance: false,
    settings: false,
  },
  finance: {
    orders: true,
    products: true,
    inventory: false,
    bookings: true,
    customers: true,
    staff: false,
    contracts: true,
    complaints: false,
    finance: true,
    settings: false,
  },
};

export class MemoryAuthRepo implements AuthRepo {
  t: Tables;

  constructor(private readonly clock: FakeClock) {
    const now = clock.now();
    this.t = {
      cities: [
        {
          id: randomUUID(),
          code: 'hyderabad',
          name: 'Hyderabad',
          status: 'live',
          createdAt: now,
          updatedAt: now,
        },
      ],
      users: [],
      credentials: [],
      recoveryCodes: [],
      cityAccess: [],
      permissions: Object.entries(DEFAULT_MATRIX).flatMap(([role, areas]) =>
        Object.entries(areas).map(([area, allowed]) => ({
          id: randomUUID(),
          role: role as UserRole,
          area: area as PermissionArea,
          allowed,
          createdAt: now,
          updatedAt: now,
        })),
      ),
      sessions: [],
      challenges: [],
      invites: [],
      resets: [],
      audit: [],
      events: [],
    };
  }

  private stamp() {
    const now = this.clock.now();
    return { id: randomUUID(), createdAt: now, updatedAt: now };
  }

  // Cities

  listCities() {
    const order = { live: 0, planned: 1 };
    return Promise.resolve(
      [...this.t.cities].sort(
        (a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name),
      ),
    );
  }

  findCity(id: string) {
    return Promise.resolve(this.t.cities.find((c) => c.id === id) ?? null);
  }

  findCitiesByIds(ids: string[]) {
    return Promise.resolve(this.t.cities.filter((c) => ids.includes(c.id)));
  }

  createCity(data: { code: string; name: string; status: CityStatus }) {
    if (this.t.cities.some((c) => c.code === data.code)) throw new UniqueViolation('code');
    const city: City = { ...this.stamp(), ...data };
    this.t.cities.push(city);
    return Promise.resolve(city);
  }

  updateCity(id: string, data: { name?: string; status?: CityStatus }) {
    const city = this.t.cities.find((c) => c.id === id);
    if (!city) throw new Error('No city');
    Object.assign(city, data, { updatedAt: this.clock.now() });
    return Promise.resolve({ ...city });
  }

  lockLiveCityIds() {
    return Promise.resolve(this.t.cities.filter((c) => c.status === 'live').map((c) => c.id));
  }

  // Users

  findUser(id: string) {
    return Promise.resolve(this.copy(this.t.users.find((u) => u.id === id)));
  }

  findUserByPhone(role: UserRole, phone: string) {
    return Promise.resolve(
      this.copy(this.t.users.find((u) => u.role === role && u.phone === phone)),
    );
  }

  findActiveAdminByEmail(email: string) {
    return Promise.resolve(
      this.copy(
        this.t.users.find(
          (u) => u.email === email && ADMIN_ROLES.includes(u.role) && u.archivedAt === null,
        ),
      ),
    );
  }

  listActiveAdmins() {
    return Promise.resolve(
      this.t.users
        .filter((u) => ADMIN_ROLES.includes(u.role) && u.archivedAt === null)
        .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''))
        .map((u) => ({ ...u })),
    );
  }

  createUser(data: CreateUserData) {
    const user: User = {
      ...this.stamp(),
      role: data.role,
      phone: data.phone ?? null,
      email: data.email ?? null,
      name: data.name ?? null,
      status: 'active',
      cityId: data.cityId ?? null,
      allCities: data.allCities ?? false,
      lastSignInAt: null,
      archivedAt: null,
    };
    this.checkUserUnique(user);
    this.t.users.push(user);
    return Promise.resolve({ ...user });
  }

  updateUser(id: string, data: UpdateUserData) {
    const user = this.t.users.find((u) => u.id === id);
    if (!user) throw new Error('No user');
    const next = { ...user, ...data, updatedAt: this.clock.now() };
    this.checkUserUnique(next);
    Object.assign(user, next);
    return Promise.resolve({ ...user });
  }

  private checkUserUnique(user: User) {
    const others = this.t.users.filter((u) => u.id !== user.id);
    if (user.phone !== null && others.some((u) => u.role === user.role && u.phone === user.phone)) {
      throw new UniqueViolation('user');
    }
    const activeAdmin = (u: User) => ADMIN_ROLES.includes(u.role) && u.archivedAt === null;
    if (
      activeAdmin(user) &&
      user.email !== null &&
      others.some((u) => activeAdmin(u) && u.email === user.email)
    ) {
      throw new UniqueViolation('user');
    }
  }

  lockActiveOwnerIds() {
    return Promise.resolve(
      this.t.users.filter((u) => u.role === 'owner' && u.archivedAt === null).map((u) => u.id),
    );
  }

  lockUser() {
    return Promise.resolve();
  }

  // Admin sign-in data

  findCredential(userId: string) {
    return Promise.resolve(this.copy(this.t.credentials.find((c) => c.userId === userId)));
  }

  createCredential(userId: string, passwordHash: string) {
    const now = this.clock.now();
    const credential: AdminCredential = {
      ...this.stamp(),
      userId,
      passwordHash,
      totpSecretEnc: null,
      totpConfirmedAt: null,
      lastTotpStep: null,
      passwordChangedAt: now,
    };
    this.t.credentials.push(credential);
    return Promise.resolve({ ...credential });
  }

  updateCredential(userId: string, data: UpdateCredentialData) {
    const credential = this.t.credentials.find((c) => c.userId === userId);
    if (!credential) throw new Error('No credential');
    Object.assign(credential, data, { updatedAt: this.clock.now() });
    return Promise.resolve();
  }

  advanceTotpStep(userId: string, step: number) {
    const credential = this.t.credentials.find((c) => c.userId === userId);
    if (!credential || (credential.lastTotpStep !== null && credential.lastTotpStep >= step)) {
      return Promise.resolve(false);
    }
    credential.lastTotpStep = step;
    return Promise.resolve(true);
  }

  replaceRecoveryCodes(userId: string, codeHashes: string[]) {
    this.t.recoveryCodes = this.t.recoveryCodes.filter((c) => c.userId !== userId);
    for (const codeHash of codeHashes) {
      this.t.recoveryCodes.push({ id: randomUUID(), userId, codeHash, usedAt: null });
    }
    return Promise.resolve();
  }

  deleteRecoveryCodes(userId: string) {
    this.t.recoveryCodes = this.t.recoveryCodes.filter((c) => c.userId !== userId);
    return Promise.resolve();
  }

  useRecoveryCode(userId: string, codeHash: string, now: Date) {
    const code = this.t.recoveryCodes.find(
      (c) => c.userId === userId && c.codeHash === codeHash && c.usedAt === null,
    );
    if (!code) return Promise.resolve(false);
    code.usedAt = now;
    return Promise.resolve(true);
  }

  // City access and permissions

  getCityAccess(userId: string) {
    return Promise.resolve(
      this.t.cityAccess
        .filter((a) => a.userId === userId)
        .map((a) => a.cityId)
        .sort(),
    );
  }

  setCityAccess(userId: string, cityIds: string[]) {
    this.t.cityAccess = this.t.cityAccess.filter((a) => a.userId !== userId);
    for (const cityId of cityIds) this.t.cityAccess.push({ userId, cityId });
    return Promise.resolve();
  }

  listRolePermissions() {
    return Promise.resolve(this.t.permissions.map((p) => ({ ...p })));
  }

  setRolePermissions(rows: { role: UserRole; area: PermissionArea; allowed: boolean }[]) {
    for (const row of rows) {
      const existing = this.t.permissions.find((p) => p.role === row.role && p.area === row.area);
      if (existing) existing.allowed = row.allowed;
      else this.t.permissions.push({ ...this.stamp(), ...row });
    }
    return Promise.resolve();
  }

  // Sessions

  createSession(data: CreateSessionData) {
    const session: Session = {
      ...this.stamp(),
      userId: data.userId,
      group: data.group,
      refreshHash: data.refreshHash,
      previousRefreshHash: null,
      remember: data.remember,
      expiresAt: data.expiresAt,
      lastRefreshAt: null,
      revokedAt: null,
      revokedReason: null,
      userAgent: data.userAgent ?? null,
      ip: data.ip ?? null,
    };
    this.t.sessions.push(session);
    return Promise.resolve({ ...session });
  }

  findSessionWithUser(id: string): Promise<SessionWithUser | null> {
    const session = this.t.sessions.find((s) => s.id === id);
    const user = session && this.t.users.find((u) => u.id === session.userId);
    return Promise.resolve(session && user ? { ...session, user: { ...user } } : null);
  }

  findSessionByRefresh(refreshHash: string) {
    return Promise.resolve(this.copy(this.t.sessions.find((s) => s.refreshHash === refreshHash)));
  }

  findSessionByPreviousRefresh(refreshHash: string) {
    return Promise.resolve(
      this.copy(this.t.sessions.find((s) => s.previousRefreshHash === refreshHash)),
    );
  }

  rotateRefresh(id: string, oldHash: string, newHash: string, expiresAt: Date, now: Date) {
    const session = this.t.sessions.find(
      (s) => s.id === id && s.refreshHash === oldHash && s.revokedAt === null,
    );
    if (!session) return Promise.resolve(false);
    Object.assign(session, {
      refreshHash: newHash,
      previousRefreshHash: oldHash,
      expiresAt,
      lastRefreshAt: now,
    });
    return Promise.resolve(true);
  }

  revokeSession(id: string, reason: string, now: Date) {
    const session = this.t.sessions.find((s) => s.id === id && s.revokedAt === null);
    if (session) Object.assign(session, { revokedAt: now, revokedReason: reason });
    return Promise.resolve();
  }

  revokeUserSessions(userId: string, reason: string, now: Date, exceptId?: string) {
    let count = 0;
    for (const session of this.t.sessions) {
      if (session.userId === userId && session.revokedAt === null && session.id !== exceptId) {
        Object.assign(session, { revokedAt: now, revokedReason: reason });
        count++;
      }
    }
    return Promise.resolve(count);
  }

  // Admin challenges

  createChallenge(data: CreateChallengeData) {
    const challenge: AdminChallenge = {
      ...this.stamp(),
      ...data,
      attempts: 0,
      pendingSecretEnc: null,
      usedAt: null,
    };
    this.t.challenges.push(challenge);
    return Promise.resolve({ ...challenge });
  }

  findChallengeByHash(tokenHash: string) {
    return Promise.resolve(this.copy(this.t.challenges.find((c) => c.tokenHash === tokenHash)));
  }

  reserveChallengeAttempt(id: string, max: number) {
    const challenge = this.t.challenges.find(
      (c) => c.id === id && c.usedAt === null && c.attempts < max,
    );
    if (!challenge) return Promise.resolve(false);
    challenge.attempts++;
    return Promise.resolve(true);
  }

  countRecentChallengeAttempts(userId: string, since: Date) {
    return Promise.resolve(
      this.t.challenges
        .filter((c) => c.userId === userId && c.createdAt >= since)
        .reduce((sum, c) => sum + c.attempts, 0),
    );
  }

  setChallengeSecret(id: string, pendingSecretEnc: string) {
    const challenge = this.t.challenges.find((c) => c.id === id);
    if (challenge) challenge.pendingSecretEnc = pendingSecretEnc;
    return Promise.resolve();
  }

  consumeChallenge(id: string, now: Date) {
    const challenge = this.t.challenges.find((c) => c.id === id && c.usedAt === null);
    if (!challenge) return Promise.resolve(false);
    challenge.usedAt = now;
    return Promise.resolve(true);
  }

  voidChallenges(userId: string, now: Date) {
    for (const challenge of this.t.challenges) {
      if (challenge.userId === userId && challenge.usedAt === null) challenge.usedAt = now;
    }
    return Promise.resolve();
  }

  // Invites

  createInvite(data: CreateInviteData) {
    if (
      this.t.invites.some(
        (i) => i.email === data.email && i.acceptedAt === null && i.cancelledAt === null,
      )
    ) {
      throw new UniqueViolation('email');
    }
    const invite: Invite = {
      ...this.stamp(),
      ...data,
      acceptedAt: null,
      acceptedUserId: null,
      cancelledAt: null,
    };
    this.t.invites.push(invite);
    return Promise.resolve({ ...invite });
  }

  findInvite(id: string) {
    return Promise.resolve(this.copy(this.t.invites.find((i) => i.id === id)));
  }

  findInviteByHash(tokenHash: string) {
    return Promise.resolve(this.copy(this.t.invites.find((i) => i.tokenHash === tokenHash)));
  }

  findPendingInviteByEmail(email: string) {
    return Promise.resolve(
      this.copy(
        this.t.invites.find(
          (i) => i.email === email && i.acceptedAt === null && i.cancelledAt === null,
        ),
      ),
    );
  }

  listPendingInvites() {
    return Promise.resolve(
      this.t.invites
        .filter((i) => i.acceptedAt === null && i.cancelledAt === null)
        .sort((a, b) => a.email.localeCompare(b.email))
        .map((i) => ({ ...i })),
    );
  }

  listInvitesAcceptedBy(userIds: string[]) {
    return Promise.resolve(
      this.t.invites.filter((i) => i.acceptedUserId !== null && userIds.includes(i.acceptedUserId)),
    );
  }

  updateInvite(id: string, data: UpdateInviteData) {
    const invite = this.t.invites.find(
      (i) => i.id === id && i.acceptedAt === null && i.cancelledAt === null,
    );
    if (!invite) return Promise.resolve(null);
    Object.assign(invite, data, { updatedAt: this.clock.now() });
    return Promise.resolve({ ...invite });
  }

  cancelInvite(id: string, now: Date) {
    const invite = this.t.invites.find(
      (i) => i.id === id && i.acceptedAt === null && i.cancelledAt === null,
    );
    if (!invite) return Promise.resolve(false);
    invite.cancelledAt = now;
    return Promise.resolve(true);
  }

  acceptInvite(id: string, userId: string, now: Date) {
    const invite = this.t.invites.find(
      (i) => i.id === id && i.acceptedAt === null && i.cancelledAt === null && i.expiresAt > now,
    );
    if (!invite) return Promise.resolve(false);
    Object.assign(invite, { acceptedAt: now, acceptedUserId: userId });
    return Promise.resolve(true);
  }

  // Password resets

  createReset(userId: string, tokenHash: string, expiresAt: Date) {
    const reset: PasswordReset = { ...this.stamp(), userId, tokenHash, expiresAt, usedAt: null };
    this.t.resets.push(reset);
    return Promise.resolve({ ...reset });
  }

  findResetByHash(tokenHash: string) {
    return Promise.resolve(this.copy(this.t.resets.find((r) => r.tokenHash === tokenHash)));
  }

  useReset(id: string, now: Date) {
    const reset = this.t.resets.find((r) => r.id === id && r.usedAt === null && r.expiresAt > now);
    if (!reset) return Promise.resolve(false);
    reset.usedAt = now;
    return Promise.resolve(true);
  }

  voidResets(userId: string, now: Date) {
    for (const reset of this.t.resets) {
      if (reset.userId === userId && reset.usedAt === null) reset.usedAt = now;
    }
    return Promise.resolve();
  }

  // Audit log

  insertAudit(entry: AuditEntryData) {
    const now = this.clock.now();
    this.t.audit.push({
      ...this.stamp(),
      at: now,
      actorId: entry.actorId,
      actorRole: entry.actorRole,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      changes: (entry.changes ?? null) as AuditLog['changes'],
      requestId: entry.requestId ?? null,
    });
    return Promise.resolve();
  }

  listAudit(filter: AuditFilter, skip: number, take: number) {
    const matches = this.t.audit
      .filter(
        (e) =>
          (filter.actorId === undefined || e.actorId === filter.actorId) &&
          (filter.action === undefined || e.action === filter.action) &&
          (filter.entityType === undefined || e.entityType === filter.entityType) &&
          (filter.entityId === undefined || e.entityId === filter.entityId) &&
          (filter.from === undefined || e.at >= filter.from) &&
          (filter.to === undefined || e.at < filter.to),
      )
      .reverse();
    return Promise.resolve({ items: matches.slice(skip, skip + take), total: matches.length });
  }

  private copy<T extends object>(row: T | undefined): T | null {
    return row === undefined ? null : { ...row };
  }
}

/**
 * Prisma reports a broken rule as a rejected promise, never as a synchronous throw. This makes
 * every method of the fake do the same, so code that holds a promise before awaiting it behaves
 * as it would on PostgreSQL (the contract suite in test/integration checks it).
 */
function rejectInsteadOfThrow<T extends object>(target: T): T {
  return new Proxy(target, {
    get(obj, key, receiver) {
      const value: unknown = Reflect.get(obj, key, receiver);
      if (typeof value !== 'function') return value;
      return (...args: unknown[]): unknown => {
        try {
          return (value as (...a: unknown[]) => unknown).apply(obj, args);
        } catch (err) {
          return Promise.reject(err instanceof Error ? err : new Error(String(err)));
        }
      };
    },
  });
}

/** A transaction copies the tables first and puts them back if it throws. */
export class MemoryAuthStore extends AuthStore {
  readonly repo: MemoryAuthRepo;

  constructor(clock: FakeClock) {
    super();
    this.repo = rejectInsteadOfThrow(new MemoryAuthRepo(clock));
  }

  /** All that OutboxService.add() uses of a Prisma transaction. */
  private readonly db = {
    outboxEvent: {
      create: ({ data }: { data: Pick<OutboxEvent, 'type' | 'payload'> }) => {
        const { type, payload } = data;
        const event = { id: randomUUID(), type, payload, createdAt: new Date() };
        this.repo.t.events.push(event);
        return Promise.resolve({ id: event.id });
      },
    },
  } as unknown as Prisma.TransactionClient;

  async transaction<T>(fn: (tx: AuthRepo, db: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    const before = structuredClone(this.repo.t);
    try {
      return await fn(this.repo, this.db);
    } catch (err) {
      this.repo.t = before;
      throw err;
    }
  }
}
