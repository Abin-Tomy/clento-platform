import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type AuthApp, createAuthApp } from './harness.js';

/* Customer and staff sign-in by phone OTP, sessions and refresh (docs/routes/login-and-roles.md). */

describe('phone sign-in (customer and staff apps)', () => {
  let t: AuthApp;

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

  describe('customer', () => {
    it('sends a code, signs in, creates the account at the first sign-in', async () => {
      const send = await t
        .http()
        .post('/v1/customer/auth/otp')
        .send({ phone: '98765 43210' })
        .expect(202);
      expect(send.body).toEqual({ resendAfterSeconds: 60, expiresInSeconds: 300 });
      expect(send.headers['cache-control']).toBe('no-store');
      const code = t.lastCode('+919876543210');

      const res = await t
        .http()
        .post('/v1/customer/auth/otp/verify')
        .send({ phone: '+919876543210', code })
        .expect(200);
      expect(res.body).toMatchObject({
        accessToken: expect.any(String),
        refreshToken: expect.stringMatching(/^rt_/),
        isNewUser: true,
      });
      expect(Date.parse(res.body.accessTokenExpiresAt) - t.clock.now().getTime()).toBe(900_000);

      const me = await t.http().get('/v1/customer/me').set(t.bearer(res.body)).expect(200);
      expect(me.body).toMatchObject({ phone: '+919876543210', name: null, email: null });

      t.clock.advance(61_000);
      const again = await t.signInPhone('customer', '9876543210');
      expect(again.isNewUser).toBe(false);
    });

    it('lets the customer change their name and email', async () => {
      const tokens = await t.signInPhone('customer', '9876500001');
      const res = await t
        .http()
        .patch('/v1/customer/me')
        .set(t.bearer(tokens))
        .send({ name: 'Ravi Kumar', email: 'Ravi@HotelGrand.in' })
        .expect(200);
      expect(res.body).toMatchObject({ name: 'Ravi Kumar', email: 'ravi@hotelgrand.in' });
      const cleared = await t
        .http()
        .patch('/v1/customer/me')
        .set(t.bearer(tokens))
        .send({ email: null })
        .expect(200);
      expect(cleared.body.email).toBeNull();
      const noName = await t
        .http()
        .patch('/v1/customer/me')
        .set(t.bearer(tokens))
        .send({ name: null })
        .expect(400);
      expect(noName.body.error.fields[0].field).toBe('name');
    });

    it('lists only live cities', async () => {
      const tokens = await t.signInPhone('customer', '9876500002');
      const res = await t.http().get('/v1/customer/cities').set(t.bearer(tokens)).expect(200);
      expect(res.body.items).toEqual([
        { id: t.hyderabad.id, code: 'hyderabad', name: 'Hyderabad', status: 'live' },
      ]);
    });

    it('refuses a wrong code, then voids the code after five attempts', async () => {
      const phone = '+919876500003';
      await t.http().post('/v1/customer/auth/otp').send({ phone }).expect(202);
      const code = t.lastCode(phone);
      const wrong = code === '000000' ? '111111' : '000000';
      for (let i = 0; i < 5; i++) {
        const res = await t
          .http()
          .post('/v1/customer/auth/otp/verify')
          .send({ phone, code: wrong })
          .expect(401);
        expect(res.body.error.code).toBe('OTP_INVALID');
      }
      const blocked = await t
        .http()
        .post('/v1/customer/auth/otp/verify')
        .send({ phone, code })
        .expect(429);
      expect(blocked.body.error.code).toBe('OTP_RATE_LIMITED');
      expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
      // The code is void: even the right one fails now.
      const after = await t
        .http()
        .post('/v1/customer/auth/otp/verify')
        .send({ phone, code })
        .expect(401);
      expect(after.body.error.code).toBe('OTP_EXPIRED');
    });

    it('expires a code after five minutes, and a code works only once', async () => {
      const phone = '+919876500004';
      await t.http().post('/v1/customer/auth/otp').send({ phone }).expect(202);
      t.clock.advance(301_000);
      const expired = await t
        .http()
        .post('/v1/customer/auth/otp/verify')
        .send({ phone, code: t.lastCode(phone) })
        .expect(401);
      expect(expired.body.error.code).toBe('OTP_EXPIRED');

      await t.http().post('/v1/customer/auth/otp').send({ phone }).expect(202);
      const code = t.lastCode(phone);
      await t.http().post('/v1/customer/auth/otp/verify').send({ phone, code }).expect(200);
      const reused = await t
        .http()
        .post('/v1/customer/auth/otp/verify')
        .send({ phone, code })
        .expect(401);
      expect(reused.body.error.code).toBe('OTP_EXPIRED');
    });

    it('limits sends per phone: one a minute, five an hour, ten a day', async () => {
      const phone = '+919876500005';
      await t.http().post('/v1/customer/auth/otp').send({ phone }).expect(202);
      const soon = await t.http().post('/v1/customer/auth/otp').send({ phone }).expect(429);
      expect(soon.body.error.code).toBe('OTP_RATE_LIMITED');
      expect(Number(soon.headers['retry-after'])).toBeLessThanOrEqual(60);

      for (let i = 0; i < 4; i++) {
        t.clock.advance(61_000);
        await t.http().post('/v1/customer/auth/otp').send({ phone }).expect(202);
      }
      t.clock.advance(61_000);
      await t.http().post('/v1/customer/auth/otp').send({ phone }).expect(429);

      for (let i = 0; i < 5; i++) {
        t.clock.advance(3_601_000);
        await t.http().post('/v1/customer/auth/otp').send({ phone }).expect(202);
      }
      t.clock.advance(3_601_000);
      const daily = await t.http().post('/v1/customer/auth/otp').send({ phone }).expect(429);
      expect(daily.body.error.code).toBe('OTP_RATE_LIMITED');
    });

    it('limits sends per IP address: thirty an hour', async () => {
      for (let i = 0; i < 30; i++) {
        await t
          .http()
          .post('/v1/customer/auth/otp')
          .send({ phone: `+91700000${String(i).padStart(4, '0')}` })
          .expect(202);
      }
      await t.http().post('/v1/customer/auth/otp').send({ phone: '+917000009999' }).expect(429);
    });

    it('refuses to send codes while the cache Redis is down', async () => {
      t.cache.down = true;
      const res = await t
        .http()
        .post('/v1/customer/auth/otp')
        .send({ phone: '+919876500006' })
        .expect(503);
      expect(res.body.error.code).toBe('OTP_UNAVAILABLE');
      const verify = await t
        .http()
        .post('/v1/customer/auth/otp/verify')
        .send({ phone: '+919876500006', code: '123456' })
        .expect(503);
      expect(verify.body.error.code).toBe('OTP_UNAVAILABLE');
    });

    it('answers a bad phone number with a field error', async () => {
      const res = await t.http().post('/v1/customer/auth/otp').send({ phone: '12345' }).expect(400);
      expect(res.body.error).toMatchObject({
        code: 'VALIDATION_FAILED',
        fields: [{ field: 'phone', message: 'Enter a 10-digit Indian mobile number.' }],
      });
    });

    it('refuses a disabled customer', async () => {
      const tokens = await t.signInPhone('customer', '9876500007');
      const user = await t.store.repo.findUserByPhone('customer', '+919876500007');
      await t.store.repo.updateUser(user!.id, { status: 'disabled' });
      await t.http().get('/v1/customer/me').set(t.bearer(tokens)).expect(401);

      await t.http().post('/v1/customer/auth/otp').send({ phone: '9876500007' }).expect(202);
      const res = await t
        .http()
        .post('/v1/customer/auth/otp/verify')
        .send({ phone: '9876500007', code: t.lastCode('+919876500007') })
        .expect(403);
      expect(res.body.error.code).toBe('ACCOUNT_DISABLED');
    });
  });

  describe('staff', () => {
    it('signs in an active staff user, with no isNewUser', async () => {
      const staff = await t.createStaff('+919000000001');
      const tokens = await t.signInPhone('staff', '9000000001');
      expect(tokens.isNewUser).toBeUndefined();
      const me = await t.http().get('/v1/staff/me').set(t.bearer(tokens)).expect(200);
      expect(me.body).toEqual({
        id: staff.id,
        phone: '+919000000001',
        name: 'Suresh',
        cityId: t.hyderabad.id,
      });
    });

    it('answers an unknown number exactly like a staff number, and sends nothing', async () => {
      await t.createStaff('+919000000002');
      const sentBefore = t.sms.sent.length;
      const known = await t
        .http()
        .post('/v1/staff/auth/otp')
        .send({ phone: '+919000000002' })
        .expect(202);
      const unknown = await t
        .http()
        .post('/v1/staff/auth/otp')
        .send({ phone: '+919000000099' })
        .expect(202);
      expect(unknown.body).toEqual(known.body);
      await new Promise((resolve) => setImmediate(resolve));
      expect(t.sms.sent.length).toBe(sentBefore + 1);
      expect(t.sms.sent.at(-1)?.phone).toBe('+919000000002');

      // Verifying a guess fails the same way for both numbers.
      for (const phone of ['+919000000002', '+919000000099']) {
        const res = await t
          .http()
          .post('/v1/staff/auth/otp/verify')
          .send({ phone, code: '123456' });
        expect([res.status, res.body.error.code]).toEqual([401, 'OTP_INVALID']);
      }
    });

    it('never creates a staff account and refuses a disabled staff user', async () => {
      await t.createStaff('+919000000003', 'disabled');
      await t.http().post('/v1/staff/auth/otp').send({ phone: '+919000000003' }).expect(202);
      await new Promise((resolve) => setImmediate(resolve));
      expect(t.sms.sent.some((s) => s.phone === '+919000000003')).toBe(false);
      expect(await t.store.repo.findUserByPhone('staff', '+919000000099')).toBeNull();
    });

    it('keeps customer and staff accounts on one phone apart', async () => {
      await t.createStaff('+919000000004');
      const staffTokens = await t.signInPhone('staff', '9000000004');
      const customerTokens = await t.signInPhone('customer', '9000000004');
      // A staff token does not open customer routes, and the other way round.
      await t.http().get('/v1/customer/me').set(t.bearer(staffTokens)).expect(403);
      await t.http().get('/v1/staff/me').set(t.bearer(customerTokens)).expect(403);
    });
  });

  describe('sessions', () => {
    it('refreshes, rotating the refresh token', async () => {
      const first = await t.signInPhone('customer', '9876511111');
      const res = await t
        .http()
        .post('/v1/customer/auth/refresh')
        .send({ refreshToken: first.refreshToken })
        .expect(200);
      expect(res.body.refreshToken).not.toBe(first.refreshToken);
      await t.http().get('/v1/customer/me').set(t.bearer(res.body)).expect(200);
    });

    it('revokes the whole session when a retired refresh token is used again', async () => {
      const first = await t.signInPhone('customer', '9876511112');
      const second = (
        await t
          .http()
          .post('/v1/customer/auth/refresh')
          .send({ refreshToken: first.refreshToken })
          .expect(200)
      ).body;
      const reuse = await t
        .http()
        .post('/v1/customer/auth/refresh')
        .send({ refreshToken: first.refreshToken })
        .expect(401);
      expect(reuse.body.error.code).toBe('REFRESH_INVALID');
      // The thief's copy killed the session: the newest tokens stop working too.
      await t
        .http()
        .post('/v1/customer/auth/refresh')
        .send({ refreshToken: second.refreshToken })
        .expect(401);
      await t.http().get('/v1/customer/me').set(t.bearer(second)).expect(401);
    });

    it('takes a refresh token only in the group that issued it', async () => {
      const tokens = await t.signInPhone('customer', '9876511113');
      const res = await t
        .http()
        .post('/v1/staff/auth/refresh')
        .send({ refreshToken: tokens.refreshToken })
        .expect(401);
      expect(res.body.error.code).toBe('REFRESH_INVALID');
      await t
        .http()
        .post('/v1/admin/auth/refresh')
        .send({ refreshToken: tokens.refreshToken })
        .expect(401);
    });

    it('expires the access token after 15 minutes; refresh then works', async () => {
      const tokens = await t.signInPhone('customer', '9876511114');
      t.clock.advance(15 * 60_000 + 10_000);
      const res = await t.http().get('/v1/customer/me').set(t.bearer(tokens)).expect(401);
      expect(res.body.error.code).toBe('UNAUTHENTICATED');
      expect(res.headers['www-authenticate']).toBe('Bearer');
      await t
        .http()
        .post('/v1/customer/auth/refresh')
        .send({ refreshToken: tokens.refreshToken })
        .expect(200);
    });

    it('ends an app session 90 days after the last refresh', async () => {
      const tokens = await t.signInPhone('customer', '9876511115');
      t.clock.advance(89 * 86_400_000);
      const next = (
        await t
          .http()
          .post('/v1/customer/auth/refresh')
          .send({ refreshToken: tokens.refreshToken })
          .expect(200)
      ).body;
      t.clock.advance(89 * 86_400_000);
      await t
        .http()
        .post('/v1/customer/auth/refresh')
        .send({ refreshToken: next.refreshToken })
        .expect(200);
      t.clock.advance(91 * 86_400_000);
      const stale = await t.signInPhone('customer', '9876511116');
      t.clock.advance(91 * 86_400_000);
      await t
        .http()
        .post('/v1/customer/auth/refresh')
        .send({ refreshToken: stale.refreshToken })
        .expect(401);
    });

    it('logs out: the access and refresh tokens stop working', async () => {
      const tokens = await t.signInPhone('customer', '9876511117');
      await t.http().post('/v1/customer/auth/logout').set(t.bearer(tokens)).expect(204);
      await t.http().get('/v1/customer/me').set(t.bearer(tokens)).expect(401);
      await t
        .http()
        .post('/v1/customer/auth/refresh')
        .send({ refreshToken: tokens.refreshToken })
        .expect(401);
    });

    it('refuses a missing, malformed, altered or unsigned token', async () => {
      const tokens = await t.signInPhone('customer', '9876511118');
      await t.http().get('/v1/customer/me').expect(401);
      await t.http().get('/v1/customer/me').set('Authorization', 'Basic abc').expect(401);
      const [header, payload, signature] = tokens.accessToken.split('.');
      const claims = JSON.parse(Buffer.from(payload!, 'base64url').toString());
      const forged = Buffer.from(
        JSON.stringify({ ...claims, role: 'owner', group: 'admin' }),
      ).toString('base64url');
      await t
        .http()
        .get('/v1/customer/me')
        .set('Authorization', `Bearer ${header}.${forged}.${signature}`)
        .expect(401);
      const none = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
      await t
        .http()
        .get('/v1/customer/me')
        .set('Authorization', `Bearer ${none}.${payload}.`)
        .expect(401);
    });
  });
});
