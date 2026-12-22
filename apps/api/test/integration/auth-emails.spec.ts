import { Test, type TestingModule } from '@nestjs/testing';
import { Queue } from 'bullmq';
import { afterAll, beforeAll, beforeEach, describe, expect, inject, it, vi } from 'vitest';
import { APP_CONFIG, ConfigModule } from '../../src/common/config/config.module.js';
import { loadConfig } from '../../src/common/config/config.js';
import type { AdminSignInService } from '../../src/modules/auth/admin-sign-in.service.js';
import { AuditService } from '../../src/modules/auth/audit.service.js';
import { AuthWorkerModule } from '../../src/modules/auth/auth.worker.module.js';
import { Clock } from '../../src/modules/auth/clock.js';
import { TokenHasher } from '../../src/modules/auth/crypto/tokens.js';
import { EmailLinks } from '../../src/modules/auth/email-links.js';
import { InviteService } from '../../src/modules/auth/invite.service.js';
import { PasswordResetService } from '../../src/modules/auth/password-reset.service.js';
import type { PermissionsService } from '../../src/modules/auth/permissions.service.js';
import { type EmailMessage, EmailSender } from '../../src/modules/auth/senders/senders.js';
import type { SessionService } from '../../src/modules/auth/session.service.js';
import { AuthStore } from '../../src/modules/auth/store/auth.repo.js';
import { TeamService } from '../../src/modules/auth/team.service.js';
import { OutboxService } from '../../src/outbox/outbox.service.js';
import { OutboxWorkerModule } from '../../src/outbox/outbox.worker.module.js';
import { PrismaModule } from '../../src/prisma/prisma.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { FakeClock } from '../fakes/fake-clock.js';
import { MemoryAuthCache } from '../fakes/memory-auth-cache.js';

/*
 * An invite and a password reset from the service to the sent email, through the real tables,
 * relay and queue. Redis database 14 keeps a worker on this machine from taking the jobs.
 */

function config() {
  const redis = new URL(process.env.QUEUE_REDIS_URL ?? '');
  redis.pathname = '/14';
  return loadConfig({
    ...process.env,
    DATABASE_URL: inject('testDatabaseUrl'),
    QUEUE_REDIS_URL: redis.toString(),
    OUTBOX_POLL_MS: '50',
    OUTBOX_BACKOFF_MS: '10',
  });
}

describe('invite and reset emails', () => {
  const sent: EmailMessage[] = [];
  let failNext = false;
  const sender: EmailSender = {
    send: (message) => {
      if (failNext) {
        failNext = false;
        return Promise.reject(new Error('SMTP is down'));
      }
      sent.push(message);
      return Promise.resolve();
    },
  };
  const meta = { requestId: 'test', userAgent: 'test', ip: '127.0.0.1' };
  let worker: TestingModule;
  let prisma: PrismaService;
  let invites: InviteService;
  let team: TeamService;
  let resets: PasswordResetService;

  beforeAll(async () => {
    const settings = config();
    const raw = new Queue('outbox', { connection: { url: settings.queueRedisUrl } });
    await raw.obliterate({ force: true });
    await raw.close();
    worker = await Test.createTestingModule({
      imports: [ConfigModule, PrismaModule, OutboxWorkerModule, AuthWorkerModule],
    })
      .overrideProvider(APP_CONFIG)
      .useValue(settings)
      .overrideProvider(EmailSender)
      .useValue(sender)
      .compile();
    prisma = worker.get(PrismaService);
    const get = <T>(type: abstract new (...args: never[]) => T): T =>
      worker.get<T>(type, { strict: false });
    const [store, hasher, links] = [get(AuthStore), get(TokenHasher), get(EmailLinks)];
    const [outbox, clock] = [get(OutboxService), get(Clock)];
    const audit = new AuditService(store);
    const sessions = {} as SessionService;
    const signIn = {} as AdminSignInService;
    invites = new InviteService(store, hasher, links, outbox, signIn, audit, clock);
    team = new TeamService(store, invites, {} as PermissionsService, sessions, audit, clock);
    const cache = new MemoryAuthCache(new FakeClock());
    resets = new PasswordResetService(store, cache, hasher, links, outbox, sessions, audit, clock);
  });

  beforeEach(async () => {
    sent.length = 0;
    await prisma.$executeRaw`TRUNCATE outbox_deliveries, outbox_events, audit_log, recovery_codes,
      admin_city_access, admin_challenges, sessions, invites, password_resets, admin_credentials,
      users CASCADE`;
  });

  afterAll(async () => {
    await worker?.close();
  });

  const arrived = () => vi.waitFor(() => expect(sent).toHaveLength(1), { timeout: 5_000 });
  const token = () => decodeURIComponent(/token=(\S+)/.exec(sent[0]!.text)![1]!);
  const finished = () =>
    vi.waitFor(async () =>
      expect(await prisma.outboxDelivery.findMany()).toMatchObject([
        { status: 'done', lastError: null },
      ]),
    );

  it('sends an invite after a failed attempt, with a link that opens it', async () => {
    const owner = await prisma.user.create({
      data: { role: 'owner', email: 'owner@clento.in', name: 'Ramchander S.', allCities: true },
    });
    const actor = { id: owner.id, role: 'owner' } as Parameters<TeamService['invite']>[0];
    // Saved before the worker starts: nothing is lost while it is down.
    failNext = true;
    const input = { email: 'venu@clento.in', role: 'store' as const, allCities: true };
    await team.invite(actor, input, meta);
    await worker.init();
    await arrived();
    expect(sent[0]!.to).toBe('venu@clento.in');
    expect(await invites.show(token())).toMatchObject({ email: 'venu@clento.in', role: 'store' });
    await finished();
  });

  it('sends a password reset with a link that is saved only as a hash', async () => {
    const user = await prisma.user.create({
      data: { role: 'store', email: 'priya@clento.in', allCities: true },
    });
    await worker.get(AuthStore, { strict: false }).repo.createCredential(user.id, 'not used here');
    await resets.request('nobody@clento.in');
    await resets.request('Priya@clento.in');
    await arrived();
    expect(sent[0]!.to).toBe('priya@clento.in');
    const [reset] = await prisma.passwordReset.findMany();
    expect(worker.get(TokenHasher, { strict: false }).hash('reset', token())).toBe(
      reset!.tokenHash,
    );
    await finished();
    expect(JSON.stringify(await prisma.outboxEvent.findMany())).not.toContain(token());
  });
});
