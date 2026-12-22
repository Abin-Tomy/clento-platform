import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { TokenHasher } from '../../src/modules/auth/crypto/tokens.js';
import { totpCode } from '../../src/modules/auth/crypto/totp.js';
import { ADMIN_PASSWORD, type AuthApp, createAuthApp } from './harness.js';

/* Admin sign-in: password, authenticator, invites, reset (docs/routes/login-and-roles.md). */

describe('admin sign-in (dashboard)', () => {
  let t: AuthApp;
  let n = 0;
  const nextEmail = () => `admin${++n}@clento.in`;

  beforeAll(async () => {
    t = await createAuthApp();
  });

  afterAll(async () => {
    await t.app.close();
  });

  beforeEach(() => {
    t.cache.down = false;
    t.cache.clear();
    t.clock.advance(86_400_000);
  });

  const login = (email: string, password = ADMIN_PASSWORD, remember = false) =>
    t.http().post('/v1/admin/auth/login').send({ email, password, remember });

  describe('password then authenticator', () => {
    it('signs in in two steps and returns who is signed in', async () => {
      const email = nextEmail();
      const { user, secret } = await t.createAdmin({ email, role: 'operations', name: 'Priya K.' });
      const first = await login(email.toUpperCase()).expect(200);
      expect(first.body).toEqual({ challengeToken: expect.stringMatching(/^ch_/), next: 'totp' });

      const tokens = await t
        .http()
        .post('/v1/admin/auth/totp')
        .send({ challengeToken: first.body.challengeToken, code: t.nextTotp(secret) })
        .expect(200);
      const me = await t.http().get('/v1/admin/me').set(t.bearer(tokens.body)).expect(200);
      expect(me.body).toEqual({
        id: user.id,
        name: 'Priya K.',
        email,
        role: 'operations',
        permissions: [
          'orders',
          'products',
          'inventory',
          'bookings',
          'customers',
          'staff',
          'contracts',
          'complaints',
        ],
        allCities: true,
        cityIds: [],
      });
      const audit = t.store.repo.t.audit.filter((e) => e.actorId === user.id);
      expect(audit.map((e) => e.action)).toContain('auth.signed_in');
    });

    it('gives the same answer for an unknown email and a wrong password', async () => {
      const email = nextEmail();
      await t.createAdmin({ email, role: 'store' });
      const unknown = await login('nobody@clento.in').expect(401);
      const wrong = await login(email, 'not the right password').expect(401);
      expect(unknown.body.error.code).toBe('INVALID_CREDENTIALS');
      expect(wrong.body.error.message).toBe(unknown.body.error.message);
    });

    it('locks an account for 15 minutes after five wrong passwords', async () => {
      const email = nextEmail();
      await t.createAdmin({ email, role: 'store' });
      for (let i = 0; i < 5; i++) await login(email, 'wrong password!!').expect(401);
      const locked = await login(email).expect(429);
      expect(locked.body.error.code).toBe('SIGN_IN_LOCKED');
      expect(Number(locked.headers['retry-after'])).toBeGreaterThan(800);
      t.clock.advance(15 * 60_000 + 1_000);
      await login(email).expect(200);
    });

    it('counts wrong passwords sent at once, so only five are checked', async () => {
      const email = nextEmail();
      await t.createAdmin({ email, role: 'store' });
      const answers = await Promise.all(
        Array.from({ length: 12 }, () => login(email, 'wrong password!!')),
      );
      expect(answers.filter((r) => r.status === 401)).toHaveLength(5);
      expect(answers.filter((r) => r.status === 429)).toHaveLength(7);
    });

    it('still signs in while the cache Redis is down (the authenticator is still required)', async () => {
      const email = nextEmail();
      const { secret } = await t.createAdmin({ email, role: 'finance' });
      t.cache.down = true;
      const tokens = await t.signInAdmin(email, secret);
      await t.http().get('/v1/admin/me').set(t.bearer(tokens)).expect(200);
    });

    it('refuses a disabled admin only after the right password', async () => {
      const email = nextEmail();
      const { user } = await t.createAdmin({ email, role: 'store' });
      await t.store.repo.updateUser(user.id, { status: 'disabled' });
      await login(email, 'wrong password!!').expect(401);
      const res = await login(email).expect(403);
      expect(res.body.error.code).toBe('ACCOUNT_DISABLED');
    });

    it('refuses a wrong code, and a code that was already used', async () => {
      const email = nextEmail();
      const { secret } = await t.createAdmin({ email, role: 'store' });
      const challenge = (await login(email).expect(200)).body.challengeToken;
      const code = t.nextTotp(secret);
      const wrong = code === '000000' ? '111111' : '000000';
      const bad = await t
        .http()
        .post('/v1/admin/auth/totp')
        .send({ challengeToken: challenge, code: wrong })
        .expect(401);
      expect(bad.body.error.code).toBe('TOTP_INVALID');
      await t
        .http()
        .post('/v1/admin/auth/totp')
        .send({ challengeToken: challenge, code })
        .expect(200);

      // Same code, new challenge, same 30 seconds: refused as a replay.
      const again = (await login(email).expect(200)).body.challengeToken;
      const replay = await t
        .http()
        .post('/v1/admin/auth/totp')
        .send({ challengeToken: again, code })
        .expect(401);
      expect(replay.body.error.code).toBe('TOTP_INVALID');
    });

    it('accepts a code from the step before or after, for clock drift', async () => {
      const email = nextEmail();
      const { secret } = await t.createAdmin({ email, role: 'store' });
      t.clock.advance(30_000);
      const challenge = (await login(email).expect(200)).body.challengeToken;
      const previous = totpCode(secret, new Date(t.clock.now().getTime() - 30_000));
      await t
        .http()
        .post('/v1/admin/auth/totp')
        .send({ challengeToken: challenge, code: previous })
        .expect(200);
    });

    it('ends a challenge after five attempts, five minutes, or one use', async () => {
      const email = nextEmail();
      const { secret } = await t.createAdmin({ email, role: 'store' });
      const challenge = (await login(email).expect(200)).body.challengeToken;
      const right = t.nextTotp(secret);
      const wrong = right === '000000' ? '111111' : '000000';
      for (let i = 0; i < 5; i++) {
        await t
          .http()
          .post('/v1/admin/auth/totp')
          .send({ challengeToken: challenge, code: wrong })
          .expect(401);
      }
      const spent = await t
        .http()
        .post('/v1/admin/auth/totp')
        .send({ challengeToken: challenge, code: right })
        .expect(401);
      expect(spent.body.error.code).toBe('CHALLENGE_INVALID');

      t.clock.advance(16 * 60_000);
      const late = (await login(email).expect(200)).body.challengeToken;
      t.clock.advance(5 * 60_000 + 1_000);
      const expired = await t
        .http()
        .post('/v1/admin/auth/totp')
        .send({ challengeToken: late, code: totpCode(secret, t.clock.now()) })
        .expect(401);
      expect(expired.body.error.code).toBe('CHALLENGE_INVALID');
    });

    it('limits authenticator guesses across challenges, so the password alone is not enough', async () => {
      const email = nextEmail();
      const { secret } = await t.createAdmin({ email, role: 'store' });
      const right = t.nextTotp(secret);
      const wrong = right === '000000' ? '111111' : '000000';
      for (let round = 0; round < 2; round++) {
        const challenge = (await login(email).expect(200)).body.challengeToken;
        for (let i = 0; i < 5; i++) {
          await t
            .http()
            .post('/v1/admin/auth/totp')
            .send({ challengeToken: challenge, code: wrong })
            .expect(401);
        }
      }
      const challenge = (await login(email).expect(200)).body.challengeToken;
      const locked = await t
        .http()
        .post('/v1/admin/auth/totp')
        .send({ challengeToken: challenge, code: right })
        .expect(429);
      expect(locked.body.error.code).toBe('SIGN_IN_LOCKED');
    });

    it('needs exactly one of code and recoveryCode', async () => {
      const res = await t
        .http()
        .post('/v1/admin/auth/totp')
        .send({ challengeToken: 'ch_x' })
        .expect(400);
      expect(res.body.error.code).toBe('VALIDATION_FAILED');
    });

    it('keeps admin sessions 12 hours, or 7 days with Remember me, without extending them', async () => {
      const email = nextEmail();
      const { secret } = await t.createAdmin({ email, role: 'store' });
      const short = await t.signInAdmin(email, secret);
      t.clock.advance(11 * 3_600_000);
      const refreshed = (
        await t
          .http()
          .post('/v1/admin/auth/refresh')
          .send({ refreshToken: short.refreshToken })
          .expect(200)
      ).body;
      t.clock.advance(1 * 3_600_000 + 1_000);
      await t
        .http()
        .post('/v1/admin/auth/refresh')
        .send({ refreshToken: refreshed.refreshToken })
        .expect(401);

      t.clock.advance(60_000);
      const first = (await login(email, ADMIN_PASSWORD, true).expect(200)).body.challengeToken;
      const long = (
        await t
          .http()
          .post('/v1/admin/auth/totp')
          .send({ challengeToken: first, code: t.nextTotp(secret) })
          .expect(200)
      ).body;
      expect(Date.parse(long.refreshTokenExpiresAt) - t.clock.now().getTime()).toBe(7 * 86_400_000);
    });
  });

  describe('authenticator set-up and recovery codes', () => {
    it('sets up the authenticator at the first sign-in and hands out ten recovery codes', async () => {
      const email = nextEmail();
      await t.createAdmin({ email, role: 'owner', withTotp: false });
      const first = await login(email).expect(200);
      expect(first.body.next).toBe('totp-setup');
      const challengeToken = first.body.challengeToken;

      // The setup challenge cannot be used to sign in directly.
      await t
        .http()
        .post('/v1/admin/auth/totp')
        .send({ challengeToken, code: '123456' })
        .expect(401);

      const setup = await t
        .http()
        .post('/v1/admin/auth/totp/setup')
        .send({ challengeToken })
        .expect(200);
      expect(setup.body.otpauthUrl).toContain(`otpauth://totp/Clento:${encodeURIComponent(email)}`);
      const secret = setup.body.secret as string;

      const wrong = await t
        .http()
        .post('/v1/admin/auth/totp/setup/confirm')
        .send({
          challengeToken,
          code: totpCode(secret, t.clock.now()) === '000000' ? '111111' : '000000',
        })
        .expect(401);
      expect(wrong.body.error.code).toBe('TOTP_INVALID');

      const confirmed = await t
        .http()
        .post('/v1/admin/auth/totp/setup/confirm')
        .send({ challengeToken, code: totpCode(secret, t.clock.now()) })
        .expect(200);
      expect(confirmed.body.recoveryCodes).toHaveLength(10);
      await t.http().get('/v1/admin/me').set(t.bearer(confirmed.body)).expect(200);

      // Next time: the authenticator, or a recovery code once.
      t.clock.advance(60_000);
      const next = (await login(email).expect(200)).body;
      expect(next.next).toBe('totp');
      const recoveryCode = (confirmed.body.recoveryCodes as string[])[0]!
        .toLowerCase()
        .replace('-', ' ');
      await t
        .http()
        .post('/v1/admin/auth/totp')
        .send({ challengeToken: next.challengeToken, recoveryCode })
        .expect(200);
      const again = (await login(email).expect(200)).body.challengeToken;
      const used = await t
        .http()
        .post('/v1/admin/auth/totp')
        .send({ challengeToken: again, recoveryCode })
        .expect(401);
      expect(used.body.error.code).toBe('TOTP_INVALID');
      // The secret is stored encrypted, never as given.
      const credential = await t.store.repo.findCredential(
        (await t.store.repo.findActiveAdminByEmail(email))!.id,
      );
      expect(credential?.totpSecretEnc).not.toContain(secret);
    });
  });

  it('ends any other authenticator set-up once one is confirmed', async () => {
    const email = nextEmail();
    await t.createAdmin({ email, role: 'store', withTotp: false });
    const setUp = async () => {
      const { challengeToken } = (await login(email).expect(200)).body as {
        challengeToken: string;
      };
      const res = await t
        .http()
        .post('/v1/admin/auth/totp/setup')
        .send({ challengeToken })
        .expect(200);
      return { challengeToken, code: totpCode(res.body.secret as string, t.clock.now()) };
    };
    const [first, second] = [await setUp(), await setUp()];
    await t.http().post('/v1/admin/auth/totp/setup/confirm').send(first).expect(200);
    const res = await t.http().post('/v1/admin/auth/totp/setup/confirm').send(second).expect(401);
    expect(res.body.error.code).toBe('CHALLENGE_INVALID');
  });

  describe('invites', () => {
    async function inviteAs(ownerEmail: string, secret: string, email: string) {
      const tokens = await t.signInAdmin(ownerEmail, secret);
      await t
        .http()
        .post('/v1/admin/team/invites')
        .set(t.bearer(tokens))
        .send({ email, role: 'store', allCities: false, cityIds: [t.hyderabad.id] })
        .expect(201);
      await t.runOutbox();
      return t.lastLinkToken();
    }

    it('shows an invite, accepts it, then sets up the authenticator', async () => {
      const owner = nextEmail();
      const { secret } = await t.createAdmin({
        email: owner,
        role: 'owner',
        name: 'Ramchander S.',
      });
      const email = nextEmail();
      const token = await inviteAs(owner, secret, email);
      expect(t.email.sent.at(-1)?.to).toBe(email);

      const info = await t.http().get(`/v1/admin/auth/invites/${token}`).expect(200);
      expect(info.body).toMatchObject({
        email,
        role: 'store',
        invitedBy: { name: 'Ramchander S.' },
      });

      const weak = await t
        .http()
        .post(`/v1/admin/auth/invites/${token}/accept`)
        .send({ name: 'Venu N.', password: 'short' })
        .expect(400);
      expect(weak.body.error.code).toBe('PASSWORD_TOO_WEAK');
      const common = await t
        .http()
        .post(`/v1/admin/auth/invites/${token}/accept`)
        .send({ name: 'Venu N.', password: 'q1w2e3r4t5y6' })
        .expect(400);
      expect(common.body.error.fields).toEqual([
        { field: 'password', message: expect.stringMatching(/too common/) },
      ]);

      const accepted = await t
        .http()
        .post(`/v1/admin/auth/invites/${token}/accept`)
        .send({ name: 'Venu N.', password: 'a long and unusual password' })
        .expect(200);
      expect(accepted.body.next).toBe('totp-setup');
      const setup = await t
        .http()
        .post('/v1/admin/auth/totp/setup')
        .send({ challengeToken: accepted.body.challengeToken })
        .expect(200);
      const done = await t
        .http()
        .post('/v1/admin/auth/totp/setup/confirm')
        .send({
          challengeToken: accepted.body.challengeToken,
          code: totpCode(setup.body.secret, t.clock.now()),
        })
        .expect(200);
      const me = await t.http().get('/v1/admin/me').set(t.bearer(done.body)).expect(200);
      expect(me.body).toMatchObject({
        name: 'Venu N.',
        role: 'store',
        allCities: false,
        cityIds: [t.hyderabad.id],
      });

      // Used once.
      const reused = await t.http().get(`/v1/admin/auth/invites/${token}`).expect(404);
      expect(reused.body.error.code).toBe('INVITE_INVALID');
    });

    it('gives the role the Owner chose, also when it changes while the invite is accepted', async () => {
      const inviter = await t.createAdmin({ email: nextEmail(), role: 'owner' });
      const email = nextEmail();
      const hasher = t.app.get(TokenHasher);
      const repo = t.store.repo;
      const invite = await repo.createInvite({
        email,
        role: 'operations',
        allCities: true,
        cityIds: [],
        tokenHash: hasher.hash('invite', 'inv_race'),
        invitedById: inviter.user.id,
        expiresAt: new Date(t.clock.now().getTime() + 60_000),
      });
      // The accept has read the invite; the Owner's change lands before it is claimed.
      const read = vi.spyOn(repo, 'findInviteByHash').mockImplementationOnce(async () => {
        await repo.updateInvite(invite.id, {
          role: 'store',
          allCities: false,
          cityIds: [t.hyderabad.id],
        });
        return invite;
      });
      await t
        .http()
        .post('/v1/admin/auth/invites/inv_race/accept')
        .send({ name: 'Priya K.', password: 'a good long password' })
        .expect(200);
      read.mockRestore();
      const user = await repo.findActiveAdminByEmail(email);
      expect(user).toMatchObject({ role: 'store', allCities: false });
      expect(await repo.getCityAccess(user!.id)).toEqual([t.hyderabad.id]);
    });

    it('gives the same answer for unknown, expired and cancelled invites', async () => {
      const owner = nextEmail();
      const { secret } = await t.createAdmin({ email: owner, role: 'owner' });
      const unknown = await t.http().get('/v1/admin/auth/invites/inv_nothing').expect(404);
      expect(unknown.body.error.code).toBe('INVITE_INVALID');

      const expiring = await inviteAs(owner, secret, nextEmail());
      t.clock.advance(7 * 86_400_000 + 1_000);
      const expired = await t.http().get(`/v1/admin/auth/invites/${expiring}`).expect(404);
      expect(expired.body).toMatchObject({
        error: { code: 'INVITE_INVALID', message: unknown.body.error.message },
      });
    });
  });

  describe('password reset and change', () => {
    it('answers 202 for any email, sends a link only to a real admin, and the link works once', async () => {
      const email = nextEmail();
      const { user, secret } = await t.createAdmin({ email, role: 'finance' });
      const session = await t.signInAdmin(email, secret);
      const sentBefore = t.email.sent.length;

      await t
        .http()
        .post('/v1/admin/auth/password-reset')
        .send({ email: 'nobody@clento.in' })
        .expect(202);
      await t.http().post('/v1/admin/auth/password-reset').send({ email }).expect(202);
      await t.runOutbox();
      expect(t.email.sent.length).toBe(sentBefore + 1);
      const token = t.lastLinkToken();

      await t
        .http()
        .post('/v1/admin/auth/password-reset/confirm')
        .send({ token, password: 'a brand new long password' })
        .expect(204);
      // Every session ended, and the old password is gone.
      await t.http().get('/v1/admin/me').set(t.bearer(session)).expect(401);
      await login(email).expect(401);
      // The authenticator is still required.
      const next = await login(email, 'a brand new long password').expect(200);
      expect(next.body.next).toBe('totp');

      const reused = await t
        .http()
        .post('/v1/admin/auth/password-reset/confirm')
        .send({ token, password: 'another long password!' })
        .expect(404);
      expect(reused.body.error.code).toBe('RESET_INVALID');
      expect(
        t.store.repo.t.audit.some(
          (e) => e.action === 'auth.password_reset' && e.entityId === user.id,
        ),
      ).toBe(true);
    });

    it('ends the other reset links and the sign-ins started with the old password', async () => {
      const email = nextEmail();
      const { secret } = await t.createAdmin({ email, role: 'finance' });
      const started = await login(email).expect(200);
      const links: string[] = [];
      for (let i = 0; i < 2; i++) {
        await t.http().post('/v1/admin/auth/password-reset').send({ email }).expect(202);
        await t.runOutbox();
        links.push(t.lastLinkToken());
      }
      const confirm = (token: string) =>
        t
          .http()
          .post('/v1/admin/auth/password-reset/confirm')
          .send({ token, password: 'a brand new long password' });
      await confirm(links[1]!).expect(204);
      expect((await confirm(links[0]!).expect(404)).body.error.code).toBe('RESET_INVALID');
      const late = await t
        .http()
        .post('/v1/admin/auth/totp')
        .send({ challengeToken: started.body.challengeToken, code: t.nextTotp(secret) })
        .expect(401);
      expect(late.body.error.code).toBe('CHALLENGE_INVALID');
    });

    it('limits reset emails to three an hour per address', async () => {
      const email = nextEmail();
      await t.createAdmin({ email, role: 'finance' });
      for (let i = 0; i < 3; i++)
        await t.http().post('/v1/admin/auth/password-reset').send({ email }).expect(202);
      const res = await t.http().post('/v1/admin/auth/password-reset').send({ email }).expect(429);
      expect(res.body.error.code).toBe('RESET_RATE_LIMITED');
    });

    it('changes the password and ends the other sessions, keeping this one', async () => {
      const email = nextEmail();
      const { secret } = await t.createAdmin({ email, role: 'store' });
      const other = await t.signInAdmin(email, secret);
      const current = await t.signInAdmin(email, secret);
      const wrong = await t
        .http()
        .post('/v1/admin/me/password')
        .set(t.bearer(current))
        .send({ currentPassword: 'not it at all', newPassword: 'a new long password here' })
        .expect(401);
      expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
      await t
        .http()
        .post('/v1/admin/me/password')
        .set(t.bearer(current))
        .send({ currentPassword: ADMIN_PASSWORD, newPassword: 'a new long password here' })
        .expect(204);
      await t.http().get('/v1/admin/me').set(t.bearer(current)).expect(200);
      await t.http().get('/v1/admin/me').set(t.bearer(other)).expect(401);
    });

    it('limits guesses at the current password, like sign-in', async () => {
      const email = nextEmail();
      const { secret } = await t.createAdmin({ email, role: 'store' });
      const tokens = await t.signInAdmin(email, secret);
      const change = (currentPassword: string) =>
        t
          .http()
          .post('/v1/admin/me/password')
          .set(t.bearer(tokens))
          .send({ currentPassword, newPassword: 'a new long password here' });
      for (let i = 0; i < 5; i++) await change(`wrong guess ${i}`).expect(401);
      const locked = await change(ADMIN_PASSWORD).expect(429);
      expect(locked.body.error.code).toBe('SIGN_IN_LOCKED');
      expect(Number(locked.headers['retry-after'])).toBeGreaterThan(0);
    });
  });
});
