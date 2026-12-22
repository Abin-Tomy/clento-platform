import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import {
  type AuditEntryData,
  type AuditFilter,
  type AuthRepo,
  AuthStore,
  type CreateChallengeData,
  type CreateInviteData,
  type CreateSessionData,
  type CreateUserData,
  UniqueViolation,
  type UpdateCredentialData,
  type UpdateInviteData,
  type UpdateUserData,
  type UserRole,
} from './auth.repo.js';

const ADMIN_DB_ROLES: UserRole[] = ['superAdmin', 'owner', 'operations', 'store', 'finance'];

/** Turns Prisma's unique-constraint error (P2002) into UniqueViolation; rethrows anything else. */
async function unique<T>(target: string, write: Promise<T>): Promise<T> {
  try {
    return await write;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new UniqueViolation(target);
    }
    throw err;
  }
}

/** AuthRepo on PrismaService or on a transaction's client. */
export class PrismaAuthRepo implements AuthRepo {
  constructor(private readonly db: Prisma.TransactionClient) {}

  // Cities

  listCities() {
    return this.db.city.findMany({ orderBy: [{ status: 'asc' }, { name: 'asc' }] });
  }

  findCity(id: string) {
    return this.db.city.findUnique({ where: { id } });
  }

  findCitiesByIds(ids: string[]) {
    return this.db.city.findMany({ where: { id: { in: ids } } });
  }

  createCity(data: { code: string; name: string; status: 'live' | 'planned' }) {
    return unique('code', this.db.city.create({ data }));
  }

  updateCity(id: string, data: { name?: string; status?: 'live' | 'planned' }) {
    return this.db.city.update({ where: { id }, data });
  }

  async lockLiveCityIds(): Promise<string[]> {
    const rows = await this.db.$queryRaw<{ id: string }[]>`
      SELECT id FROM cities WHERE status = 'live'::city_status ORDER BY id FOR UPDATE`;
    return rows.map((row) => row.id);
  }

  // Users

  findUser(id: string) {
    return this.db.user.findUnique({ where: { id } });
  }

  findUserByPhone(role: UserRole, phone: string) {
    return this.db.user.findUnique({ where: { role_phone: { role, phone } } });
  }

  findActiveAdminByEmail(email: string) {
    return this.db.user.findFirst({
      where: { email, role: { in: ADMIN_DB_ROLES }, archivedAt: null },
    });
  }

  listActiveAdmins() {
    return this.db.user.findMany({
      where: { role: { in: ADMIN_DB_ROLES }, archivedAt: null },
      orderBy: { name: 'asc' },
    });
  }

  createUser(data: CreateUserData) {
    return unique('user', this.db.user.create({ data }));
  }

  updateUser(id: string, data: UpdateUserData) {
    return unique('user', this.db.user.update({ where: { id }, data }));
  }

  async lockActiveOwnerIds(): Promise<string[]> {
    const rows = await this.db.$queryRaw<{ id: string }[]>`
      SELECT id FROM users
      WHERE role = 'owner'::user_role AND archived_at IS NULL
      ORDER BY id FOR UPDATE`;
    return rows.map((row) => row.id);
  }

  async lockUser(id: string): Promise<void> {
    await this.db.$queryRaw`SELECT id FROM users WHERE id = ${id}::uuid FOR UPDATE`;
  }

  // Admin sign-in data

  findCredential(userId: string) {
    return this.db.adminCredential.findUnique({ where: { userId } });
  }

  createCredential(userId: string, passwordHash: string) {
    return this.db.adminCredential.create({ data: { userId, passwordHash } });
  }

  async updateCredential(userId: string, data: UpdateCredentialData): Promise<void> {
    await this.db.adminCredential.update({ where: { userId }, data });
  }

  async advanceTotpStep(userId: string, step: number): Promise<boolean> {
    const { count } = await this.db.adminCredential.updateMany({
      where: { userId, OR: [{ lastTotpStep: null }, { lastTotpStep: { lt: step } }] },
      data: { lastTotpStep: step },
    });
    return count === 1;
  }

  async replaceRecoveryCodes(userId: string, codeHashes: string[]): Promise<void> {
    await this.db.recoveryCode.deleteMany({ where: { userId } });
    await this.db.recoveryCode.createMany({
      data: codeHashes.map((codeHash) => ({ userId, codeHash })),
    });
  }

  async deleteRecoveryCodes(userId: string): Promise<void> {
    await this.db.recoveryCode.deleteMany({ where: { userId } });
  }

  async useRecoveryCode(userId: string, codeHash: string, now: Date): Promise<boolean> {
    const { count } = await this.db.recoveryCode.updateMany({
      where: { userId, codeHash, usedAt: null },
      data: { usedAt: now },
    });
    return count === 1;
  }

  // City access and permissions

  async getCityAccess(userId: string): Promise<string[]> {
    const rows = await this.db.adminCityAccess.findMany({
      where: { userId },
      select: { cityId: true },
      orderBy: { cityId: 'asc' },
    });
    return rows.map((row) => row.cityId);
  }

  async setCityAccess(userId: string, cityIds: string[]): Promise<void> {
    await this.db.adminCityAccess.deleteMany({ where: { userId } });
    if (cityIds.length > 0) {
      await this.db.adminCityAccess.createMany({
        data: cityIds.map((cityId) => ({ userId, cityId })),
      });
    }
  }

  listRolePermissions() {
    return this.db.rolePermission.findMany();
  }

  async setRolePermissions(
    rows: { role: UserRole; area: Prisma.RolePermissionCreateInput['area']; allowed: boolean }[],
  ): Promise<void> {
    for (const { role, area, allowed } of rows) {
      await this.db.rolePermission.upsert({
        where: { role_area: { role, area } },
        create: { role, area, allowed },
        update: { allowed },
      });
    }
  }

  // Sessions

  createSession(data: CreateSessionData) {
    return this.db.session.create({ data });
  }

  findSessionWithUser(id: string) {
    return this.db.session.findUnique({ where: { id }, include: { user: true } });
  }

  findSessionByRefresh(refreshHash: string) {
    return this.db.session.findUnique({ where: { refreshHash } });
  }

  findSessionByPreviousRefresh(refreshHash: string) {
    return this.db.session.findUnique({ where: { previousRefreshHash: refreshHash } });
  }

  async rotateRefresh(
    id: string,
    oldHash: string,
    newHash: string,
    expiresAt: Date,
    now: Date,
  ): Promise<boolean> {
    const { count } = await this.db.session.updateMany({
      where: { id, refreshHash: oldHash, revokedAt: null },
      data: { refreshHash: newHash, previousRefreshHash: oldHash, expiresAt, lastRefreshAt: now },
    });
    return count === 1;
  }

  async revokeSession(id: string, reason: string, now: Date): Promise<void> {
    await this.db.session.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: now, revokedReason: reason },
    });
  }

  async revokeUserSessions(
    userId: string,
    reason: string,
    now: Date,
    exceptId?: string,
  ): Promise<number> {
    const { count } = await this.db.session.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(exceptId === undefined ? {} : { id: { not: exceptId } }),
      },
      data: { revokedAt: now, revokedReason: reason },
    });
    return count;
  }

  // Admin challenges

  createChallenge(data: CreateChallengeData) {
    return this.db.adminChallenge.create({ data });
  }

  findChallengeByHash(tokenHash: string) {
    return this.db.adminChallenge.findUnique({ where: { tokenHash } });
  }

  async reserveChallengeAttempt(id: string, max: number): Promise<boolean> {
    const { count } = await this.db.adminChallenge.updateMany({
      where: { id, usedAt: null, attempts: { lt: max } },
      data: { attempts: { increment: 1 } },
    });
    return count === 1;
  }

  async countRecentChallengeAttempts(userId: string, since: Date): Promise<number> {
    const result = await this.db.adminChallenge.aggregate({
      where: { userId, createdAt: { gte: since } },
      _sum: { attempts: true },
    });
    return result._sum.attempts ?? 0;
  }

  async setChallengeSecret(id: string, pendingSecretEnc: string): Promise<void> {
    await this.db.adminChallenge.update({ where: { id }, data: { pendingSecretEnc } });
  }

  async consumeChallenge(id: string, now: Date): Promise<boolean> {
    const { count } = await this.db.adminChallenge.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: now },
    });
    return count === 1;
  }

  async voidChallenges(userId: string, now: Date): Promise<void> {
    await this.db.adminChallenge.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: now },
    });
  }

  // Invites

  createInvite(data: CreateInviteData) {
    return unique('email', this.db.invite.create({ data }));
  }

  findInvite(id: string) {
    return this.db.invite.findUnique({ where: { id } });
  }

  findInviteByHash(tokenHash: string) {
    return this.db.invite.findUnique({ where: { tokenHash } });
  }

  findPendingInviteByEmail(email: string) {
    return this.db.invite.findFirst({ where: { email, acceptedAt: null, cancelledAt: null } });
  }

  listPendingInvites() {
    return this.db.invite.findMany({
      where: { acceptedAt: null, cancelledAt: null },
      orderBy: { email: 'asc' },
    });
  }

  listInvitesAcceptedBy(userIds: string[]) {
    return this.db.invite.findMany({ where: { acceptedUserId: { in: userIds } } });
  }

  async updateInvite(id: string, data: UpdateInviteData) {
    const [invite] = await this.db.invite.updateManyAndReturn({
      where: { id, acceptedAt: null, cancelledAt: null },
      data,
    });
    return invite ?? null;
  }

  async cancelInvite(id: string, now: Date): Promise<boolean> {
    const { count } = await this.db.invite.updateMany({
      where: { id, acceptedAt: null, cancelledAt: null },
      data: { cancelledAt: now },
    });
    return count === 1;
  }

  async acceptInvite(id: string, userId: string, now: Date): Promise<boolean> {
    const { count } = await this.db.invite.updateMany({
      where: { id, acceptedAt: null, cancelledAt: null, expiresAt: { gt: now } },
      data: { acceptedAt: now, acceptedUserId: userId },
    });
    return count === 1;
  }

  // Password resets

  createReset(userId: string, tokenHash: string, expiresAt: Date) {
    return this.db.passwordReset.create({ data: { userId, tokenHash, expiresAt } });
  }

  findResetByHash(tokenHash: string) {
    return this.db.passwordReset.findUnique({ where: { tokenHash } });
  }

  async useReset(id: string, now: Date): Promise<boolean> {
    const { count } = await this.db.passwordReset.updateMany({
      where: { id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    return count === 1;
  }

  async voidResets(userId: string, now: Date): Promise<void> {
    await this.db.passwordReset.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: now },
    });
  }

  // Audit log

  async insertAudit(entry: AuditEntryData): Promise<void> {
    await this.db.auditLog.create({
      data: {
        actorId: entry.actorId,
        actorRole: entry.actorRole,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        changes: entry.changes ?? Prisma.DbNull,
        requestId: entry.requestId ?? null,
      },
    });
  }

  async listAudit(filter: AuditFilter, skip: number, take: number) {
    const where: Prisma.AuditLogWhereInput = {
      actorId: filter.actorId,
      action: filter.action,
      entityType: filter.entityType,
      entityId: filter.entityId,
      at: { gte: filter.from, lt: filter.to },
    };
    const [items, total] = await Promise.all([
      this.db.auditLog.findMany({ where, orderBy: [{ at: 'desc' }, { id: 'desc' }], skip, take }),
      this.db.auditLog.count({ where }),
    ]);
    return { items, total };
  }
}

/** The real AuthStore, on the one PrismaService. */
@Injectable()
export class PrismaAuthStore extends AuthStore {
  readonly repo: AuthRepo;

  constructor(private readonly prisma: PrismaService) {
    super();
    this.repo = new PrismaAuthRepo(prisma);
  }

  transaction<T>(fn: (tx: AuthRepo, db: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((db) => fn(new PrismaAuthRepo(db), db));
  }
}
