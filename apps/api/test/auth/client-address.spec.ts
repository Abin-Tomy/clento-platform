import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TEST_DASHBOARD_SECRET } from '../env.js';
import { ADMIN_PASSWORD, type AuthApp, createAuthApp } from './harness.js';

/* The person's address behind the dashboard (docs/routes/login-and-roles.md, question 13). */

const LIMIT = 50;

describe('client address behind the dashboard', () => {
  let t: AuthApp;
  let secret: string;
  let n = 0;

  beforeAll(async () => {
    t = await createAuthApp();
    ({ secret } = await t.createAdmin({ email: 'ram@clento.in', role: 'owner' }));
  });

  afterAll(async () => {
    await t.app.close();
  });

  const via = (address: string, key = TEST_DASHBOARD_SECRET) => ({
    'X-Clento-Client-Address': address,
    'X-Clento-Dashboard-Secret': key,
  });
  const login = (headers: Record<string, string>, email: string, password: string) =>
    t.http().post('/v1/admin/auth/login').set(headers).send({ email, password });
  const guess = (headers: Record<string, string>) =>
    login(headers, `nobody${++n}@clento.in`, 'not the password');

  it('counts wrong passwords per person, so one address does not lock out the others', async () => {
    for (let i = 0; i < LIMIT; i++) await guess(via('203.0.113.7')).expect(401);
    expect((await guess(via('203.0.113.7'))).body.error.code).toBe('SIGN_IN_LOCKED');
    await login(via('198.51.100.4'), 'ram@clento.in', ADMIN_PASSWORD).expect(200);
  });

  it('ignores the address without the right secret, or when it is not an address', async () => {
    // Different made-up addresses all count against the real one.
    for (let i = 0; i < LIMIT; i++) {
      const headers = i % 2 ? via(`192.0.2.${i}`, 'wrong') : via(`not-an-address-${i}`);
      await guess(headers).expect(401);
    }
    expect((await guess(via('192.0.2.200', 'wrong'))).body.error.code).toBe('SIGN_IN_LOCKED');
  });

  it("saves the person's address on the session", async () => {
    const headers = via('2001:db8::5');
    const start = await login(headers, 'ram@clento.in', ADMIN_PASSWORD).expect(200);
    await t
      .http()
      .post('/v1/admin/auth/totp')
      .set(headers)
      .send({ challengeToken: start.body.challengeToken, code: t.nextTotp(secret) })
      .expect(200);
    expect(t.store.repo.t.sessions.at(-1)?.ip).toBe('2001:db8::5');
  });
});
