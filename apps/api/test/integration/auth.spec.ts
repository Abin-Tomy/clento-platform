import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, inject, it } from 'vitest';
import { loadConfig } from '../../src/common/config/config.js';
import { CacheRedis } from '../../src/common/redis/redis.module.js';
import {
  AuthCache,
  CacheUnavailable,
  RedisAuthCache,
} from '../../src/modules/auth/store/auth-cache.js';
import {
  type AuthRepo,
  AuthStore,
  UniqueViolation,
} from '../../src/modules/auth/store/auth.repo.js';
import { PrismaAuthStore } from '../../src/modules/auth/store/prisma-auth.repo.js';
import { AuditService } from '../../src/modules/auth/audit.service.js';
import type { InviteService } from '../../src/modules/auth/invite.service.js';
import { PermissionsService } from '../../src/modules/auth/permissions.service.js';
import type { SessionService } from '../../src/modules/auth/session.service.js';
import { TeamService } from '../../src/modules/auth/team.service.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { FakeClock } from '../fakes/fake-clock.js';
import { MemoryAuthCache } from '../fakes/memory-auth-cache.js';
import { MemoryAuthStore } from '../fakes/memory-auth.repo.js';

/*
 * Login and roles against a real PostgreSQL (the clento_test database, migrated by
 * global-setup.ts) and the real cache Redis. Run with `npm run test:integration -w api` after
 * `npm run db:up`. Covers what the in-memory fakes cannot: constraints, row locks, races,
 * transactions, the audit-log trigger and the rate-limit script.
 */

const config = () => loadConfig({ ...process.env, DATABASE_URL: inject('testDatabaseUrl') });

let prisma: PrismaService;
let real: PrismaAuthStore;

beforeAll(() => {
  prisma = new PrismaService(config());
  real = new PrismaAuthStore(prisma);
});

afterAll(async () => {
  await prisma?.$disconnect();
});

beforeEach(async () => {
  // Everything but the reference data from the migration. TRUNCATE does not fire the audit
  // log's row trigger, which refuses UPDATE and DELETE.
  await prisma.$executeRaw`TRUNCATE audit_log, recovery_codes, admin_city_access, admin_challenges,
    sessions, invites, password_resets, admin_credentials, users CASCADE`;
  await prisma.$executeRaw`DELETE FROM cities WHERE code <> 'hyderabad'`;
  await prisma.$executeRaw`UPDATE cities SET status = 'live' WHERE code = 'hyderabad'`;
});

describe('the first migration', () => {
  it('creates Hyderabad as live and the whole permissions matrix', async () => {
    const cities = await real.repo.listCities();
    expect(cities.map((c) => [c.code, c.status])).toEqual([['hyderabad', 'live']]);
    const rows = await real.repo.listRolePermissions();
    expect(rows).toHaveLength(40);
    expect(rows.find((r) => r.role === 'owner' && r.area === 'settings')?.allowed).toBe(true);
  });

  it('refuses to change or delete an audit entry', async () => {
    await real.repo.insertAudit({
      actorId: null,
      actorRole: null,
      action: 'test.done',
      entityType: 'test',
      entityId: null,
    });
    await expect(prisma.$executeRaw`UPDATE audit_log SET action = 'changed'`).rejects.toThrow();
    await expect(prisma.$executeRaw`DELETE FROM audit_log`).rejects.toThrow();
    expect(await prisma.auditLog.count()).toBe(1);
  });
});

// The same rules, checked on the real repo and on the in-memory one the end-to-end tests use.
describe.each([
  ['PostgreSQL', () => real as AuthStore],
  ['in-memory fake', () => new MemoryAuthStore(new FakeClock()) as AuthStore],
])('AuthRepo contract: %s', (_name, makeStore) => {
  let store: AuthStore;
  let repo: AuthRepo;
  const now = new Date();

  beforeEach(() => {
    store = makeStore();
    repo = store.repo;
  });

  it('keeps one account per role and phone, so a customer and a staff user can share a number', async () => {
    await repo.createUser({ role: 'customer', phone: '+919876543210' });
    await repo.createUser({ role: 'staff', phone: '+919876543210' });
    await expect(
      repo.createUser({ role: 'customer', phone: '+919876543210' }),
    ).rejects.toBeInstanceOf(UniqueViolation);
  });

  it('keeps admin emails unique among members who are not archived', async () => {
    const first = await repo.createUser({ role: 'store', email: 'venu@clento.in' });
    await expect(
      repo.createUser({ role: 'finance', email: 'venu@clento.in' }),
    ).rejects.toBeInstanceOf(UniqueViolation);
    await repo.updateUser(first.id, { archivedAt: now });
    await repo.createUser({ role: 'finance', email: 'venu@clento.in' });
    // Customers may share an email with anyone.
    await repo.createUser({ role: 'customer', phone: '+919000000001', email: 'venu@clento.in' });
  });

  it('keeps one pending invite per email', async () => {
    const inviter = await repo.createUser({ role: 'owner', email: 'ram@clento.in' });
    const invite = {
      email: 'new@clento.in',
      role: 'store' as const,
      allCities: true,
      cityIds: [],
      invitedById: inviter.id,
      expiresAt: new Date(now.getTime() + 86_400_000),
    };
    const first = await repo.createInvite({ ...invite, tokenHash: randomUUID() });
    await expect(repo.createInvite({ ...invite, tokenHash: randomUUID() })).rejects.toBeInstanceOf(
      UniqueViolation,
    );
    expect((await repo.updateInvite(first.id, { role: 'finance' }))?.role).toBe('finance');
    expect(await repo.cancelInvite(first.id, now)).toBe(true);
    // No longer pending, so nothing changes and the caller hears so.
    expect(await repo.updateInvite(first.id, { role: 'owner' })).toBeNull();
    expect((await repo.findInvite(first.id))?.role).toBe('finance');
    expect(await repo.cancelInvite(first.id, now)).toBe(false);
    await repo.createInvite({ ...invite, tokenHash: randomUUID() });
  });

  it('rotates a refresh token once, and finds the retired one', async () => {
    const user = await repo.createUser({ role: 'customer', phone: '+919000000002' });
    const session = await repo.createSession({
      userId: user.id,
      group: 'customer',
      refreshHash: 'old',
      remember: false,
      expiresAt: new Date(now.getTime() + 86_400_000),
    });
    expect(await repo.rotateRefresh(session.id, 'old', 'new', session.expiresAt, now)).toBe(true);
    expect(await repo.rotateRefresh(session.id, 'old', 'other', session.expiresAt, now)).toBe(
      false,
    );
    expect((await repo.findSessionByPreviousRefresh('old'))?.id).toBe(session.id);
    expect(await repo.revokeUserSessions(user.id, 'test', now)).toBe(1);
    expect(await repo.rotateRefresh(session.id, 'new', 'newer', session.expiresAt, now)).toBe(
      false,
    );
  });

  it('moves the authenticator step only forward, and uses a recovery code once', async () => {
    const user = await repo.createUser({ role: 'owner', email: 'o@clento.in' });
    await repo.createCredential(user.id, 'hash');
    expect(await repo.advanceTotpStep(user.id, 100)).toBe(true);
    expect(await repo.advanceTotpStep(user.id, 100)).toBe(false);
    expect(await repo.advanceTotpStep(user.id, 99)).toBe(false);
    expect(await repo.advanceTotpStep(user.id, 101)).toBe(true);
    await repo.replaceRecoveryCodes(user.id, ['a', 'b']);
    expect(await repo.useRecoveryCode(user.id, 'a', now)).toBe(true);
    expect(await repo.useRecoveryCode(user.id, 'a', now)).toBe(false);
  });

  it('limits challenge attempts and uses a challenge once', async () => {
    const user = await repo.createUser({ role: 'owner', email: 'c@clento.in' });
    const challenge = await repo.createChallenge({
      userId: user.id,
      tokenHash: randomUUID(),
      purpose: 'totp',
      remember: false,
      expiresAt: new Date(now.getTime() + 300_000),
    });
    for (let i = 0; i < 5; i++)
      expect(await repo.reserveChallengeAttempt(challenge.id, 5)).toBe(true);
    expect(await repo.reserveChallengeAttempt(challenge.id, 5)).toBe(false);
    // Measured from the challenge's own creation time: the fake and PostgreSQL have different clocks.
    const since = new Date(challenge.createdAt.getTime() - 60_000);
    expect(await repo.countRecentChallengeAttempts(user.id, since)).toBe(5);
    const later = new Date(challenge.createdAt.getTime() + 60_000);
    expect(await repo.countRecentChallengeAttempts(user.id, later)).toBe(0);
    expect(await repo.consumeChallenge(challenge.id, now)).toBe(true);
    expect(await repo.consumeChallenge(challenge.id, now)).toBe(false);
  });

  it('voids every unused challenge and reset link of one user only', async () => {
    const [user, other] = [
      await repo.createUser({ role: 'owner', email: 'v1@clento.in' }),
      await repo.createUser({ role: 'owner', email: 'v2@clento.in' }),
    ];
    const expiresAt = new Date(Date.now() + 86_400_000);
    const start = async (userId: string) => {
      const [challengeHash, resetHash] = [randomUUID(), randomUUID()];
      await repo.createChallenge({
        userId,
        tokenHash: challengeHash,
        purpose: 'totp',
        remember: false,
        expiresAt,
      });
      await repo.createReset(userId, resetHash, expiresAt);
      return async () => [
        (await repo.findChallengeByHash(challengeHash))?.usedAt ?? null,
        (await repo.findResetByHash(resetHash))?.usedAt ?? null,
      ];
    };
    const [mine, theirs] = [await start(user.id), await start(other.id)];
    await repo.voidChallenges(user.id, now);
    await repo.voidResets(user.id, now);
    expect(await mine()).toEqual([now, now]);
    expect(await theirs()).toEqual([null, null]);
  });

  it('saves everything in a transaction or nothing', async () => {
    await expect(
      store.transaction(async (tx) => {
        await tx.createUser({ role: 'customer', phone: '+919000000003' });
        await tx.insertAudit({
          actorId: null,
          actorRole: null,
          action: 'test.rolled_back',
          entityType: 'test',
          entityId: null,
        });
        throw new Error('stop');
      }),
    ).rejects.toThrow('stop');
    expect(await repo.findUserByPhone('customer', '+919000000003')).toBeNull();
    expect((await repo.listAudit({ action: 'test.rolled_back' }, 0, 10)).total).toBe(0);
  });
});

describe('races on PostgreSQL', () => {
  it('lets only one of two refreshes with the same token win', async () => {
    const user = await real.repo.createUser({ role: 'customer', phone: '+919000000010' });
    const session = await real.repo.createSession({
      userId: user.id,
      group: 'customer',
      refreshHash: 'race-old',
      remember: false,
      expiresAt: new Date(Date.now() + 86_400_000),
    });
    const results = await Promise.all(
      ['a', 'b', 'c', 'd'].map((n) =>
        real.repo.rotateRefresh(
          session.id,
          'race-old',
          `race-new-${n}`,
          session.expiresAt,
          new Date(),
        ),
      ),
    );
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it('never archives the last Owner, even when two archives run at once', async () => {
    const a = await real.repo.createUser({ role: 'owner', email: 'a@clento.in' });
    const b = await real.repo.createUser({ role: 'owner', email: 'b@clento.in' });
    // What TeamService.archive does: lock the Owners, check, archive.
    const archive = (id: string) =>
      real.transaction(async (tx) => {
        const owners = await tx.lockActiveOwnerIds();
        if (owners.filter((o) => o !== id).length === 0) throw new Error('LAST_OWNER');
        await new Promise((resolve) => setTimeout(resolve, 50));
        await tx.updateUser(id, { archivedAt: new Date() });
      });
    const results = await Promise.allSettled([archive(a.id), archive(b.id)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await real.repo.lockActiveOwnerIds()).toHaveLength(1);
  });

  it('keeps both a role change and a city change saved at the same moment', async () => {
    const clock = new FakeClock();
    const team = new TeamService(
      real,
      {} as InviteService, // Not used by update().
      new PermissionsService(real, new MemoryAuthCache(clock)),
      {} as SessionService,
      new AuditService(real),
      clock,
    );
    const boss = await real.repo.createUser({ role: 'owner', email: 'boss@clento.in' });
    const actor = {
      id: boss.id,
      role: 'owner' as const,
      group: 'admin' as const,
      sessionId: randomUUID(),
      permissions: [],
      allCities: true,
      cityIds: [],
    };
    const meta = { requestId: 'r', ip: '127.0.0.1', userAgent: null };
    const hyderabad = (await real.repo.listCities())[0]!;
    for (let i = 0; i < 5; i++) {
      const member = await real.repo.createUser({
        role: 'owner',
        email: `m${i}@clento.in`,
        allCities: true,
      });
      await Promise.all([
        team.update(actor, member.id, { role: 'store' }, meta),
        team.update(actor, member.id, { cityIds: [hyderabad.id] }, meta),
      ]);
      expect(await real.repo.findUser(member.id)).toMatchObject({
        role: 'store',
        allCities: false,
      });
      expect(await real.repo.getCityAccess(member.id)).toEqual([hyderabad.id]);
    }
  });

  it('never makes the last live city planned, even when two changes run at once', async () => {
    const second = await real.repo.createCity({
      code: 'bengaluru',
      name: 'Bengaluru',
      status: 'live',
    });
    const hyderabad = (await real.repo.listCities()).find((c) => c.code === 'hyderabad')!;
    const plan = (id: string) =>
      real.transaction(async (tx) => {
        const live = await tx.lockLiveCityIds();
        if (live.filter((c) => c !== id).length === 0) throw new Error('LAST_LIVE_CITY');
        await new Promise((resolve) => setTimeout(resolve, 50));
        await tx.updateCity(id, { status: 'planned' });
      });
    const results = await Promise.allSettled([plan(hyderabad.id), plan(second.id)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });

  it('accepts an authenticator step once when two sign-ins race with one code', async () => {
    const user = await real.repo.createUser({ role: 'owner', email: 't@clento.in' });
    await real.repo.createCredential(user.id, 'hash');
    const results = await Promise.all([1, 2, 3].map(() => real.repo.advanceTotpStep(user.id, 500)));
    expect(results.filter(Boolean)).toHaveLength(1);
  });
});

describe('authenticator attempts on PostgreSQL', () => {
  it('stops at the limit when guesses on many challenges arrive at once (lockUser)', async () => {
    const user = await real.repo.createUser({ role: 'owner', email: 'g@clento.in' });
    const challenges = await Promise.all(
      Array.from({ length: 6 }, () =>
        real.repo.createChallenge({
          userId: user.id,
          tokenHash: randomUUID(),
          purpose: 'totp',
          remember: false,
          expiresAt: new Date(Date.now() + 300_000),
        }),
      ),
    );
    const since = new Date(Date.now() - 900_000);
    // What AdminSignInService.takeAttempt does.
    const attempt = (id: string) =>
      real.transaction(async (tx) => {
        await tx.lockUser(user.id);
        if ((await tx.countRecentChallengeAttempts(user.id, since)) >= 10) return false;
        return tx.reserveChallengeAttempt(id, 5);
      });
    const results = await Promise.all(
      challenges.flatMap((c) => [attempt(c.id), attempt(c.id), attempt(c.id)]),
    );
    expect(results.filter(Boolean)).toHaveLength(10);
    expect(await real.repo.countRecentChallengeAttempts(user.id, since)).toBe(10);
  });
});

describe('rate limits and codes in the cache Redis', () => {
  let redis: CacheRedis;
  let cache: AuthCache;
  const prefix = `test:${randomUUID()}`;

  beforeAll(() => {
    redis = new CacheRedis(config());
    cache = new RedisAuthCache(redis);
  });

  afterAll(async () => {
    const keys = await redis.client.keys(`${prefix}:*`);
    if (keys.length > 0) await redis.client.del(...keys);
    await redis.onModuleDestroy();
  });

  it('counts all rules or none, and says how long to wait', async () => {
    const rules = [
      { key: `${prefix}:minute`, limit: 1, windowSeconds: 60 },
      { key: `${prefix}:hour`, limit: 5, windowSeconds: 3_600 },
    ];
    expect(await cache.consume(rules)).toMatchObject({ allowed: true });
    const blocked = await cache.consume(rules);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(50);
    expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(60);
    // The blocked call counted nothing against the hour.
    expect(await redis.client.get(`${prefix}:hour`)).toBe('1');
    expect((await cache.check(rules)).allowed).toBe(false);
  });

  it('stores codes with an expiry and lets one of two deletes win', async () => {
    await cache.setJson(`${prefix}:code`, { hash: 'h' }, 300);
    expect(await cache.getJson(`${prefix}:code`)).toEqual({ hash: 'h' });
    const ttl = await redis.client.ttl(`${prefix}:code`);
    expect(ttl).toBeGreaterThan(290);
    const results = await Promise.all([
      cache.delete(`${prefix}:code`),
      cache.delete(`${prefix}:code`),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it('fills an absent key only, and a key holding null is not absent', async () => {
    const fake = new MemoryAuthCache(new FakeClock());
    for (const c of [cache, fake]) {
      const key = `${prefix}:absent:${c === cache ? 'redis' : 'fake'}`;
      await c.setJsonIfAbsent(key, 'first', 60);
      await c.setJsonIfAbsent(key, 'second', 60);
      expect(await c.getJson(key)).toBe('first');
      await c.setJson(key, null, 60);
      await c.setJsonIfAbsent(key, 'third', 60);
      expect(await c.getJson(key)).toBeNull();
    }
  });

  it('fails fast with CacheUnavailable when Redis cannot be reached', async () => {
    const down = new CacheRedis({ ...config(), cacheRedisUrl: 'redis://127.0.0.1:1' });
    const unreachable = new RedisAuthCache(down);
    const started = Date.now();
    await expect(
      unreachable.consume([{ key: 'x', limit: 1, windowSeconds: 60 }]),
    ).rejects.toBeInstanceOf(CacheUnavailable);
    expect(Date.now() - started).toBeLessThan(3_000);
    down.client.disconnect();
  });

  it('behaves like the in-memory fake the end-to-end tests use', async () => {
    const fake = new MemoryAuthCache(new FakeClock());
    for (const c of [cache, fake]) {
      const rule = [
        { key: `${prefix}:same:${c === cache ? 'redis' : 'fake'}`, limit: 2, windowSeconds: 60 },
      ];
      expect((await c.consume(rule)).allowed).toBe(true);
      expect((await c.consume(rule)).allowed).toBe(true);
      expect((await c.consume(rule)).allowed).toBe(false);
    }
  });
});
