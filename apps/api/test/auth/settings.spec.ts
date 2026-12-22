import { Logger } from '@nestjs/common';
import { ModulesContainer } from '@nestjs/core';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_RULE, IS_PUBLIC } from '../../src/common/auth/decorators.js';
import { hideTokens } from '../../src/common/logging/logging.module.js';
import { PermissionsService } from '../../src/modules/auth/permissions.service.js';
import { type AuthApp, createAuthApp, type Tokens } from './harness.js';

/* Team, role permissions, cities, audit log and the guard (docs/routes/login-and-roles.md). */

/** The `items` of a list response, as plain records. */
const rows = (res: { body: unknown }) => (res.body as { items: Record<string, unknown>[] }).items;

describe('Settings and access control', () => {
  let t: AuthApp;
  let superAdmin: Tokens;
  let superAdminId: string;
  let owner: Tokens;
  let ownerId: string;
  let ownerSecret: string;
  let n = 0;
  const nextEmail = () => `member${++n}@clento.in`;

  beforeAll(async () => {
    t = await createAuthApp();
    const sa = await t.createAdmin({
      email: 'abin@clento.in',
      role: 'superAdmin',
      name: 'Abin Tomy',
    });
    superAdminId = sa.user.id;
    const ow = await t.createAdmin({
      email: 'ram@clento.in',
      role: 'owner',
      name: 'Ramchander S.',
    });
    ownerId = ow.user.id;
    ownerSecret = ow.secret;
    superAdmin = await t.signInAdmin('abin@clento.in', sa.secret);
    owner = await t.signInAdmin('ram@clento.in', ow.secret);
  });

  afterAll(async () => {
    await t.app.close();
  });

  beforeEach(() => {
    t.cache.down = false;
  });

  describe('guard', () => {
    it('puts every route behind a token, except the @Public() ones, and every admin route has a rule', () => {
      const missing: string[] = [];
      let routes = 0;
      for (const module of t.app.get(ModulesContainer).values()) {
        for (const { metatype } of module.controllers.values()) {
          if (typeof metatype !== 'function') continue;
          const base = String(Reflect.getMetadata('path', metatype) ?? '');
          const classPublic = Reflect.getMetadata(IS_PUBLIC, metatype) === true;
          const proto = metatype.prototype as Record<string, unknown>;
          for (const name of Object.getOwnPropertyNames(proto)) {
            const handler = proto[name];
            if (name === 'constructor' || typeof handler !== 'function') continue;
            if (Reflect.getMetadata('method', handler) === undefined) continue;
            routes++;
            const isPublic = classPublic || Reflect.getMetadata(IS_PUBLIC, handler) === true;
            const rule =
              Reflect.getMetadata(ADMIN_RULE, handler) ?? Reflect.getMetadata(ADMIN_RULE, metatype);
            const where = `${metatype.name}.${name} (${base})`;
            if (!base.startsWith('v1/') && !isPublic)
              missing.push(`${where}: outside the groups and not @Public()`);
            if (base.startsWith('v1/admin') && !isPublic && rule === undefined)
              missing.push(`${where}: no admin rule`);
          }
        }
      }
      expect(routes).toBeGreaterThan(30);
      expect(missing).toEqual([]);
    });

    it('refuses an admin area the role does not have, and allows the Super admin everything', async () => {
      const email = nextEmail();
      const { secret } = await t.createAdmin({ email, role: 'store' });
      const store = await t.signInAdmin(email, secret);
      const res = await t.http().get('/v1/admin/team').set(t.bearer(store)).expect(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
      await t.http().get('/v1/admin/cities').set(t.bearer(store)).expect(200);
      await t.http().get('/v1/admin/audit-log').set(t.bearer(store)).expect(403);
      await t.http().get('/v1/admin/team').set(t.bearer(superAdmin)).expect(200);
    });

    it('refuses an admin token on the app routes and an app token on admin routes', async () => {
      await t.http().get('/v1/customer/me').set(t.bearer(owner)).expect(403);
      const customer = await t.signInPhone('customer', '9876522221');
      await t.http().get('/v1/admin/me').set(t.bearer(customer)).expect(403);
    });

    it('keeps invite and reset tokens out of logged URLs', () => {
      expect(hideTokens('/v1/admin/auth/invites/inv_abc123/accept')).toBe(
        '/v1/admin/auth/invites/[removed]/accept',
      );
      expect(hideTokens('/reset-password?token=rst_x&next=1')).toBe(
        '/reset-password?token=[removed]&next=1',
      );
    });

    it('keeps the invite token out of the line for a request refused before the request logger', async () => {
      const warn = vi.spyOn(Logger.prototype, 'warn');
      await t
        .http()
        .post('/v1/admin/auth/invites/inv_secret/accept')
        .set('Content-Type', 'application/json')
        .send('{"name":')
        .expect(400);
      const lines = JSON.stringify(warn.mock.calls);
      warn.mockRestore();
      expect(lines).toContain('/v1/admin/auth/invites/[removed]/accept');
      expect(lines).not.toContain('inv_secret');
    });

    it('sends security headers', async () => {
      const res = await t.http().get('/v1/admin/me').set(t.bearer(owner)).expect(200);
      expect(res.headers).toMatchObject({
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'SAMEORIGIN',
        'cache-control': 'no-store',
        'referrer-policy': 'no-referrer',
      });
      expect(res.headers['strict-transport-security']).toContain('max-age=');
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('team', () => {
    it('lists the Super admin first, then members by name, then invites', async () => {
      const email = nextEmail();
      await t
        .http()
        .post('/v1/admin/team/invites')
        .set(t.bearer(owner))
        .send({ email, role: 'finance', allCities: true, cityIds: [] })
        .expect(201);
      const res = await t
        .http()
        .get('/v1/admin/team?pageSize=100')
        .set(t.bearer(owner))
        .expect(200);
      expect(res.body.items[0]).toMatchObject({
        name: 'Abin Tomy',
        role: 'super-admin',
        status: 'active',
        allCities: true,
      });
      const invited = rows(res).find((m) => m.email === email);
      expect(invited).toMatchObject({
        status: 'invited',
        name: null,
        lastSignInAt: null,
        role: 'finance',
      });
      expect(rows(res).at(-1)?.status).toBe('invited');
      expect(res.body).toMatchObject({ page: 1, pageSize: 100, total: res.body.items.length });

      const onlyInvites = await t
        .http()
        .get('/v1/admin/team?status=invited')
        .set(t.bearer(owner))
        .expect(200);
      expect(rows(onlyInvites).every((m) => m.status === 'invited')).toBe(true);
    });

    it('refuses a second invite or member with the same email, and an unknown city', async () => {
      const email = nextEmail();
      const body = { email, role: 'store', allCities: true, cityIds: [] };
      await t.http().post('/v1/admin/team/invites').set(t.bearer(owner)).send(body).expect(201);
      const dup = await t
        .http()
        .post('/v1/admin/team/invites')
        .set(t.bearer(owner))
        .send(body)
        .expect(409);
      expect(dup.body.error.code).toBe('EMAIL_TAKEN');
      const member = await t
        .http()
        .post('/v1/admin/team/invites')
        .set(t.bearer(owner))
        .send({ ...body, email: 'ram@clento.in' })
        .expect(409);
      expect(member.body.error.code).toBe('EMAIL_TAKEN');
      const city = await t
        .http()
        .post('/v1/admin/team/invites')
        .set(t.bearer(owner))
        .send({
          ...body,
          email: nextEmail(),
          allCities: false,
          cityIds: ['0b6e1d4a-9f1e-4a51-9b3e-1d2c3b4a5f60'],
        })
        .expect(400);
      expect(city.body.error.code).toBe('CITY_NOT_FOUND');
      const none = await t
        .http()
        .post('/v1/admin/team/invites')
        .set(t.bearer(owner))
        .send({ ...body, email: nextEmail(), allCities: false, cityIds: [] })
        .expect(400);
      expect(none.body.error.code).toBe('VALIDATION_FAILED');
      const superRole = await t
        .http()
        .post('/v1/admin/team/invites')
        .set(t.bearer(owner))
        .send({ ...body, email: nextEmail(), role: 'super-admin' })
        .expect(400);
      expect(superRole.body.error.fields[0].field).toBe('role');
    });

    it('resends and cancels invites', async () => {
      const email = nextEmail();
      const created = await t
        .http()
        .post('/v1/admin/team/invites')
        .set(t.bearer(owner))
        .send({ email, role: 'store', allCities: true, cityIds: [] })
        .expect(201);
      await t.runOutbox();
      const oldToken = t.lastLinkToken();
      await t
        .http()
        .post(`/v1/admin/team/invites/${created.body.id}/resend`)
        .set(t.bearer(owner))
        .expect(204);
      // At once, before the new email is sent.
      await t.http().get(`/v1/admin/auth/invites/${oldToken}`).expect(404);
      await t.runOutbox();
      await t.http().get(`/v1/admin/auth/invites/${t.lastLinkToken()}`).expect(200);

      await t
        .http()
        .post(`/v1/admin/team/invites/${created.body.id}/cancel`)
        .set(t.bearer(owner))
        .expect(204);
      const again = await t
        .http()
        .post(`/v1/admin/team/invites/${created.body.id}/cancel`)
        .set(t.bearer(owner))
        .expect(404);
      expect(again.body.error.code).toBe('NOT_FOUND');
    });

    it('changes a role and city access, applied on the next request with no new sign-in', async () => {
      const email = nextEmail();
      const { user, secret } = await t.createAdmin({ email, role: 'store' });
      const tokens = await t.signInAdmin(email, secret);
      await t.http().get('/v1/admin/team').set(t.bearer(tokens)).expect(403);

      const res = await t
        .http()
        .patch(`/v1/admin/team/${user.id}`)
        .set(t.bearer(owner))
        .send({ role: 'owner', allCities: false, cityIds: [t.hyderabad.id] })
        .expect(200);
      expect(res.body).toMatchObject({
        role: 'owner',
        allCities: false,
        cityIds: [t.hyderabad.id],
      });
      await t.http().get('/v1/admin/team').set(t.bearer(tokens)).expect(200);
      const me = await t.http().get('/v1/admin/me').set(t.bearer(tokens)).expect(200);
      expect(me.body).toMatchObject({ role: 'owner', allCities: false, cityIds: [t.hyderabad.id] });

      const entry = t.store.repo.t.audit.find(
        (e) => e.action === 'team.member_changed' && e.entityId === user.id,
      );
      expect(entry?.changes).toMatchObject({ role: ['store', 'owner'] });
    });

    it('keeps the Super admin locked and at least one Owner', async () => {
      const locked = await t
        .http()
        .patch(`/v1/admin/team/${superAdminId}`)
        .set(t.bearer(owner))
        .send({ role: 'store' });
      expect([locked.status, locked.body.error.code]).toEqual([409, 'SUPER_ADMIN_LOCKED']);
      await t
        .http()
        .post(`/v1/admin/team/${superAdminId}/archive`)
        .set(t.bearer(owner))
        .expect(409);
      await t
        .http()
        .post(`/v1/admin/team/${superAdminId}/reset-two-factor`)
        .set(t.bearer(owner))
        .expect(409);

      // Make the original Owner the only one, then try to demote them.
      const owners = t.store.repo.t.users.filter(
        (u) => u.role === 'owner' && u.archivedAt === null && u.id !== ownerId,
      );
      for (const other of owners) await t.store.repo.updateUser(other.id, { role: 'store' });
      const last = await t
        .http()
        .patch(`/v1/admin/team/${ownerId}`)
        .set(t.bearer(superAdmin))
        .send({ role: 'finance' });
      expect([last.status, last.body.error.code]).toEqual([409, 'LAST_OWNER']);
      const archive = await t
        .http()
        .post(`/v1/admin/team/${ownerId}/archive`)
        .set(t.bearer(superAdmin));
      expect([archive.status, archive.body.error.code]).toEqual([409, 'LAST_OWNER']);
      // A refused change leaves no audit entry behind.
      expect(
        t.store.repo.t.audit.some((e) => e.action === 'team.archived' && e.entityId === ownerId),
      ).toBe(false);

      const self = await t.http().post(`/v1/admin/team/${ownerId}/archive`).set(t.bearer(owner));
      expect([self.status, self.body.error.code]).toEqual([409, 'CANNOT_ARCHIVE_SELF']);
    });

    it('archives a member: their sessions end at once', async () => {
      const email = nextEmail();
      const { user, secret } = await t.createAdmin({ email, role: 'finance' });
      const tokens = await t.signInAdmin(email, secret);
      await t.http().post(`/v1/admin/team/${user.id}/archive`).set(t.bearer(owner)).expect(204);
      await t.http().get('/v1/admin/me').set(t.bearer(tokens)).expect(401);
      await t
        .http()
        .post('/v1/admin/auth/refresh')
        .send({ refreshToken: tokens.refreshToken })
        .expect(401);
      const list = await t
        .http()
        .get('/v1/admin/team?pageSize=100')
        .set(t.bearer(owner))
        .expect(200);
      expect(rows(list).some((m) => m.id === user.id)).toBe(false);
      // The email is free again for a new invite.
      await t
        .http()
        .post('/v1/admin/team/invites')
        .set(t.bearer(owner))
        .send({ email, role: 'finance', allCities: true, cityIds: [] })
        .expect(201);
    });

    it('resets two-factor: sessions end and the next sign-in sets it up again', async () => {
      const email = nextEmail();
      const { user, secret } = await t.createAdmin({ email, role: 'finance' });
      const tokens = await t.signInAdmin(email, secret);
      await t
        .http()
        .post(`/v1/admin/team/${user.id}/reset-two-factor`)
        .set(t.bearer(owner))
        .expect(204);
      await t.http().get('/v1/admin/me').set(t.bearer(tokens)).expect(401);
      const next = await t
        .http()
        .post('/v1/admin/auth/login')
        .send({ email, password: 'correct horse battery staple' })
        .expect(200);
      expect(next.body.next).toBe('totp-setup');
    });
  });

  describe('managing Owners (question 12)', () => {
    it('lets a role with settings manage the team, but never an Owner or the permissions', async () => {
      const repo = t.store.repo;
      const grant = (allowed: boolean) =>
        repo.setRolePermissions([{ role: 'operations', area: 'settings', allowed }]);
      await grant(true);
      await t.app.get(PermissionsService).forgetMatrix();
      try {
        const email = nextEmail();
        const { user, secret } = await t.createAdmin({ email, role: 'operations' });
        const ops = t.bearer(await t.signInAdmin(email, secret));
        const { user: other } = await t.createAdmin({ email: nextEmail(), role: 'store' });
        const invite = (body: object, who: { Authorization: string }) =>
          t
            .http()
            .post('/v1/admin/team/invites')
            .set(who)
            .send({ allCities: true, cityIds: [], ...body });
        const ownerInvite = await invite(
          { email: nextEmail(), role: 'owner' },
          t.bearer(owner),
        ).expect(201);
        const storeInvite = await invite({ email: nextEmail(), role: 'store' }, ops).expect(201);

        const team = '/v1/admin/team';
        const refused = [
          invite({ email: nextEmail(), role: 'owner' }, ops),
          t.http().patch(`${team}/${user.id}`).set(ops).send({ role: 'owner' }),
          t.http().patch(`${team}/${other.id}`).set(ops).send({ role: 'owner' }),
          t.http().patch(`${team}/${ownerId}`).set(ops).send({ allCities: true }),
          t.http().patch(`${team}/${storeInvite.body.id}`).set(ops).send({ role: 'owner' }),
          t.http().patch(`${team}/${ownerInvite.body.id}`).set(ops).send({ role: 'store' }),
          t.http().post(`${team}/invites/${ownerInvite.body.id}/resend`).set(ops),
          t.http().post(`${team}/invites/${ownerInvite.body.id}/cancel`).set(ops),
          t.http().post(`${team}/${ownerId}/archive`).set(ops),
          t.http().post(`${team}/${ownerId}/reset-two-factor`).set(ops),
        ];
        for (const request of refused) {
          const res = await request;
          expect([res.status, res.body.error?.code]).toEqual([403, 'OWNER_ONLY']);
        }
        expect((await repo.findUser(user.id))?.role).toBe('operations');
        expect((await repo.findUser(ownerId))?.archivedAt).toBeNull();

        const matrix = await t.http().get('/v1/admin/roles/permissions').set(ops).expect(200);
        const save = (who: { Authorization: string }) =>
          t.http().put('/v1/admin/roles/permissions').set(who).send(matrix.body);
        expect((await save(ops)).body.error.code).toBe('FORBIDDEN');
        await save(t.bearer(owner)).expect(200);

        await t.http().patch(`${team}/${other.id}`).set(ops).send({ role: 'finance' }).expect(200);
        await t.http().post(`${team}/${other.id}/archive`).set(ops).expect(204);
        await t
          .http()
          .post(`${team}/invites/${ownerInvite.body.id}/cancel`)
          .set(t.bearer(superAdmin))
          .expect(204);
      } finally {
        await grant(false);
        await t.app.get(PermissionsService).forgetMatrix();
      }
    });
  });

  describe('role permissions', () => {
    it('reads and saves the matrix; changes apply at once; owner.settings stays on', async () => {
      const current = await t
        .http()
        .get('/v1/admin/roles/permissions')
        .set(t.bearer(owner))
        .expect(200);
      expect(current.body.roles.owner).toMatchObject({ orders: false, settings: true });

      const email = nextEmail();
      const { secret } = await t.createAdmin({ email, role: 'finance' });
      const finance = await t.signInAdmin(email, secret);
      await t.http().get('/v1/admin/team').set(t.bearer(finance)).expect(403);

      const next = structuredClone(current.body);
      next.roles.finance.settings = true;
      next.roles.owner.orders = true;
      const saved = await t
        .http()
        .put('/v1/admin/roles/permissions')
        .set(t.bearer(owner))
        .send(next)
        .expect(200);
      expect(saved.body).toEqual(next);
      await t.http().get('/v1/admin/team').set(t.bearer(finance)).expect(200);

      const entry = t.store.repo.t.audit
        .filter((e) => e.action === 'roles.permissions_changed')
        .at(-1);
      expect(entry?.changes).toEqual({
        'owner.orders': [false, true],
        'finance.settings': [false, true],
      });

      const lockedOut = structuredClone(next);
      lockedOut.roles.owner.settings = false;
      const res = await t
        .http()
        .put('/v1/admin/roles/permissions')
        .set(t.bearer(owner))
        .send(lockedOut)
        .expect(409);
      expect(res.body.error.code).toBe('PERMISSION_LOCKED');

      const partial = { roles: { owner: next.roles.owner } };
      await t
        .http()
        .put('/v1/admin/roles/permissions')
        .set(t.bearer(owner))
        .send(partial)
        .expect(400);
    });

    it('does not keep an old matrix that was read before a change and cached after it', async () => {
      const permissions = t.app.get(PermissionsService);
      t.cache.clear();
      const read = vi.spyOn(t.store.repo, 'listRolePermissions');
      const old = await t.store.repo.listRolePermissions();
      // A request reads the old rows; the change is saved and announced; then the request caches.
      read.mockImplementationOnce(async () => {
        await permissions.forgetMatrix();
        return old.map((p) => ({ ...p, allowed: false }));
      });
      expect((await permissions.matrix()).operations.orders).toBe(false);
      expect((await permissions.matrix()).operations.orders).toBe(true);
      read.mockRestore();
    });

    it('reads permissions from the database while the cache Redis is down', async () => {
      t.cache.down = true;
      await t.http().get('/v1/admin/team').set(t.bearer(owner)).expect(200);
    });
  });

  describe('cities', () => {
    it('adds and renames cities, refuses a taken code and keeps one city live', async () => {
      const list = await t.http().get('/v1/admin/cities').set(t.bearer(owner)).expect(200);
      expect(list.body.items[0]).toMatchObject({ code: 'hyderabad', status: 'live' });

      const created = await t
        .http()
        .post('/v1/admin/cities')
        .set(t.bearer(owner))
        .send({ code: 'bengaluru', name: 'Bengaluru', status: 'planned' })
        .expect(201);
      const dup = await t
        .http()
        .post('/v1/admin/cities')
        .set(t.bearer(owner))
        .send({ code: 'bengaluru', name: 'Bangalore', status: 'planned' })
        .expect(409);
      expect(dup.body.error.code).toBe('CITY_CODE_TAKEN');
      await t
        .http()
        .post('/v1/admin/cities')
        .set(t.bearer(owner))
        .send({ code: 'Bad Code', name: 'X', status: 'planned' })
        .expect(400);

      const renamed = await t
        .http()
        .patch(`/v1/admin/cities/${created.body.id}`)
        .set(t.bearer(owner))
        .send({ name: 'Bengaluru Urban' })
        .expect(200);
      expect(renamed.body.name).toBe('Bengaluru Urban');

      const last = await t
        .http()
        .patch(`/v1/admin/cities/${t.hyderabad.id}`)
        .set(t.bearer(owner))
        .send({ status: 'planned' })
        .expect(409);
      expect(last.body.error.code).toBe('LAST_LIVE_CITY');

      await t
        .http()
        .patch('/v1/admin/cities/0b6e1d4a-9f1e-4a51-9b3e-1d2c3b4a5f60')
        .set(t.bearer(owner))
        .send({ name: 'X' })
        .expect(404);

      for (const body of [{ name: null }, { status: null }]) {
        const res = await t
          .http()
          .patch(`/v1/admin/cities/${created.body.id}`)
          .set(t.bearer(owner))
          .send(body)
          .expect(400);
        expect(res.body.error.code).toBe('VALIDATION_FAILED');
      }
    });
  });

  describe('audit log', () => {
    it('lists entries newest first, filtered, for the Super admin and Owners', async () => {
      const res = await t
        .http()
        .get('/v1/admin/audit-log?pageSize=5')
        .set(t.bearer(superAdmin))
        .expect(200);
      expect(res.body.items.length).toBeGreaterThan(0);
      expect(res.body.items.length).toBeLessThanOrEqual(5);
      const times = rows(res).map((e) => Date.parse(String(e.at)));
      expect([...times].sort((a, b) => b - a)).toEqual(times);

      const cities = await t
        .http()
        .get('/v1/admin/audit-log?entityType=city')
        .set(t.bearer(owner))
        .expect(200);
      expect(rows(cities).every((e) => e.entityType === 'city')).toBe(true);
      expect(cities.body.items[0].actor).toMatchObject({
        id: ownerId,
        name: 'Ramchander S.',
        role: 'owner',
      });

      await t.http().get('/v1/admin/audit-log?from=2026-13-01').set(t.bearer(owner)).expect(400);
    });
  });

  it('signs the owner in again with a fresh code (sanity)', async () => {
    const tokens = await t.signInAdmin('ram@clento.in', ownerSecret);
    expect(tokens.accessToken).toBeTruthy();
  });
});
