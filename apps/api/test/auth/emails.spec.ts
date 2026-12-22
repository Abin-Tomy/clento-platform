import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { type AuthApp, createAuthApp, type Tokens } from './harness.js';

/*
 * The invite and reset emails through the outbox: the request saves an event, the worker's
 * handlers send. test/integration/auth-emails.spec.ts does the same through a real queue.
 */

describe('invite and reset emails', () => {
  let t: AuthApp;
  let owner: Tokens;
  let count = 0;
  const nextEmail = () => `mail${++count}@clento.in`;
  const links = () => t.email.sent.map((m) => /https?:\S+/.exec(m.text)?.[0]);

  beforeAll(async () => {
    t = await createAuthApp();
  });
  afterAll(async () => {
    await t.app.close();
  });
  beforeEach(async () => {
    const email = nextEmail();
    const { secret } = await t.createAdmin({ email, role: 'owner', name: 'Ramchander S.' });
    owner = await t.signInAdmin(email, secret);
    t.store.repo.t.events.length = 0;
    t.email.sent.length = 0;
  });

  async function invite(email: string): Promise<string> {
    const res = await t
      .http()
      .post('/v1/admin/team/invites')
      .set(t.bearer(owner))
      .send({ email, role: 'store', allCities: true, cityIds: [] })
      .expect(201);
    return res.body.id as string;
  }
  const onInvite = (id: string, action: 'resend' | 'cancel') =>
    t.http().post(`/v1/admin/team/invites/${id}/${action}`).set(t.bearer(owner)).expect(204);
  const askReset = (email: string) =>
    t.http().post('/v1/admin/auth/password-reset').send({ email }).expect(202);

  it('sends nothing in the request, and saves no token or address in the event', async () => {
    const email = nextEmail();
    await invite(email);
    expect(t.email.sent).toHaveLength(0);
    const events = await t.runOutbox();
    expect(t.email.sent).toMatchObject([{ to: email }]);
    expect(t.email.sent[0]!.text).toContain('Ramchander S. has invited you');
    const saved = JSON.stringify([events, t.store.repo.t.invites]);
    expect(saved).not.toContain(t.lastLinkToken());
    expect(JSON.stringify(events)).not.toContain(email);
  });

  it('sends the same working link when an email is repeated', async () => {
    const send = vi.spyOn(t.email, 'send').mockRejectedValueOnce(new Error('SMTP is down'));
    await invite(nextEmail());
    const event = t.store.repo.t.events[0]!;
    await expect(t.work(event)).rejects.toThrow('SMTP is down');
    await t.work(event);
    await t.work(event);
    send.mockRestore();
    expect(new Set(links()).size).toBe(1);
    expect(t.email.sent).toHaveLength(2);
    await t.http().get(`/v1/admin/auth/invites/${t.lastLinkToken()}`).expect(200);
  });

  it('sends only the newest link when an invite is resent before the first email left', async () => {
    const id = await invite(nextEmail());
    await onInvite(id, 'resend');
    expect(await t.runOutbox()).toHaveLength(2);
    expect(t.email.sent).toHaveLength(1);
    await t.http().get(`/v1/admin/auth/invites/${t.lastLinkToken()}`).expect(200);
  });

  it('does not send an invite that was cancelled or has expired', async () => {
    await onInvite(await invite(nextEmail()), 'cancel');
    await invite(nextEmail());
    t.clock.advance(7 * 86_400_000 + 1_000);
    await t.runOutbox();
    expect(t.email.sent).toHaveLength(0);
  });

  it('does not send a reset link that has expired, or to someone who was removed', async () => {
    const [late, removed] = [nextEmail(), nextEmail()];
    await t.createAdmin({ email: late, role: 'store' });
    await askReset(late);
    t.clock.advance(30 * 60_000 + 1_000);
    const { user } = await t.createAdmin({ email: removed, role: 'store' });
    await askReset(removed);
    await t.store.repo.updateUser(user.id, { archivedAt: t.clock.now() });
    expect(await t.runOutbox()).toHaveLength(2);
    expect(t.email.sent).toHaveLength(0);
  });

  it('saves no event for an unknown email, and takes as long to answer', async () => {
    const known = nextEmail();
    await t.createAdmin({ email: known, role: 'store' });
    const timed = async (email: string) => {
      const start = performance.now();
      await askReset(email);
      return performance.now() - start;
    };
    expect(await timed('nobody@clento.in')).toBeGreaterThan(240);
    expect(t.store.repo.t.events).toHaveLength(0);
    expect(await timed(known)).toBeGreaterThan(240);
    expect(t.store.repo.t.events).toHaveLength(1);
  });

  it('keeps neither the invite nor the event when saving fails', async () => {
    const email = nextEmail();
    vi.spyOn(t.store.repo, 'insertAudit').mockRejectedValueOnce(new Error('disk full'));
    await t
      .http()
      .post('/v1/admin/team/invites')
      .set(t.bearer(owner))
      .send({ email, role: 'store', allCities: true, cityIds: [] })
      .expect(500);
    expect(t.store.repo.t.events).toHaveLength(0);
    expect(t.store.repo.t.invites.some((i) => i.email === email)).toBe(false);
  });
});
