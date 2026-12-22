import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Logger } from 'nestjs-pino';
import request from 'supertest';
import { expect } from 'vitest';
import { AppModule } from '../../src/app.module.js';
import { APP_CONFIG } from '../../src/common/config/config.module.js';
import { configureApp } from '../../src/common/http/configure-app.js';
import { CacheRedis, QueueRedis } from '../../src/common/redis/redis.module.js';
import { Clock } from '../../src/modules/auth/clock.js';
import { hashPassword } from '../../src/modules/auth/crypto/password.js';
import { normalizeIndianMobile } from '../../src/modules/auth/crypto/phone.js';
import { SecretBox } from '../../src/modules/auth/crypto/secret-box.js';
import { newTotpSecret, totpCode } from '../../src/modules/auth/crypto/totp.js';
import { EmailLinks } from '../../src/modules/auth/email-links.js';
import { InviteEmailHandler } from '../../src/modules/auth/invite-email.handler.js';
import { ResetEmailHandler } from '../../src/modules/auth/reset-email.handler.js';
import {
  FakeEmailSender,
  type FakeSmsSender,
  SmsSender,
} from '../../src/modules/auth/senders/senders.js';
import { AuthCache } from '../../src/modules/auth/store/auth-cache.js';
import { AuthStore, type User, type UserRole } from '../../src/modules/auth/store/auth.repo.js';
import { OUTBOX_EVENTS } from '../../src/outbox/outbox.catalogue.js';
import type { OutboxEvent } from '../../src/outbox/outbox.handler.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { fakeDependencies, useTestEnv } from '../env.js';
import { FakeClock } from '../fakes/fake-clock.js';
import { MemoryAuthCache } from '../fakes/memory-auth-cache.js';
import { MemoryAuthStore } from '../fakes/memory-auth.repo.js';

export const ADMIN_PASSWORD = 'correct horse battery staple';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

/**
 * The real HTTP app with the database, the cache Redis and the clock replaced by fakes, so the
 * Login and roles routes can be tested end to end without Docker.
 */
export async function createAuthApp() {
  useTestEnv();
  const clock = new FakeClock();
  const store = new MemoryAuthStore(clock);
  const cache = new MemoryAuthCache(clock);
  const deps = fakeDependencies();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(deps.prisma)
    .overrideProvider(CacheRedis)
    .useValue(deps.cache)
    .overrideProvider(QueueRedis)
    .useValue(deps.queue)
    .overrideProvider(Clock)
    .useValue(clock)
    .overrideProvider(AuthStore)
    .useValue(store)
    .overrideProvider(AuthCache)
    .useValue(cache)
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ bufferLogs: true });
  app.useLogger(app.get(Logger));
  configureApp(app);
  await app.init();

  const sms = app.get<FakeSmsSender>(SmsSender);
  // The worker's part: the real handlers, run by hand on the events the requests saved.
  const email = new FakeEmailSender(app.get(APP_CONFIG));
  const parts = [store, app.get(EmailLinks), email, clock] as const;
  const handlers = [new InviteEmailHandler(...parts), new ResetEmailHandler(...parts)];
  const work = async (event: OutboxEvent) => {
    const names = OUTBOX_EVENTS[event.type] ?? [];
    for (const handler of handlers) if (names.includes(handler.name)) await handler.handle(event);
  };
  /** Does the outbox work waiting so far, and returns its events. */
  const runOutbox = async () => {
    const events = store.repo.t.events.splice(0);
    for (const event of events) await work(event);
    return events;
  };
  /** The token in the newest email. */
  const lastLinkToken = () =>
    decodeURIComponent(/token=([^\s]+)/.exec(email.sent.at(-1)?.text ?? '')?.[1] ?? '');
  const box = app.get(SecretBox);
  const http = () => request(app.getHttpServer());
  const hyderabad = store.repo.t.cities[0]!;

  const lastCode = (rawPhone: string) => {
    const phone = normalizeIndianMobile(rawPhone) ?? rawPhone;
    const sent = sms.sent.filter((s) => s.phone === phone).at(-1);
    if (!sent) throw new Error(`No code sent to ${phone}`);
    return sent.code;
  };

  /** Each step of the clock is a fresh authenticator code (codes cannot be reused). */
  const nextTotp = (secret: string) => {
    clock.advance(30_000);
    return totpCode(secret, clock.now());
  };

  async function signInPhone(group: 'customer' | 'staff', phone: string) {
    await http().post(`/v1/${group}/auth/otp`).send({ phone }).expect(202);
    const res = await http()
      .post(`/v1/${group}/auth/otp/verify`)
      .send({ phone, code: lastCode(phone) })
      .expect(200);
    // Let the per-minute send limit pass for the next sign-in in the same test.
    clock.advance(61_000);
    return res.body as Tokens & { isNewUser?: boolean };
  }

  async function createStaff(phone: string, status: 'active' | 'disabled' = 'active') {
    const user = await store.repo.createUser({
      role: 'staff',
      phone,
      name: 'Suresh',
      cityId: hyderabad.id,
    });
    if (status === 'disabled') await store.repo.updateUser(user.id, { status: 'disabled' });
    return user;
  }

  async function createAdmin(options: {
    email: string;
    role: UserRole;
    name?: string;
    password?: string;
    withTotp?: boolean;
    cityIds?: string[];
  }): Promise<{ user: User; secret: string }> {
    const repo = store.repo;
    const all = options.cityIds === undefined;
    const user = await repo.createUser({
      role: options.role,
      email: options.email,
      name: options.name ?? options.email.split('@')[0],
      allCities: all,
    });
    if (!all) await repo.setCityAccess(user.id, options.cityIds!);
    await repo.createCredential(user.id, await hashPassword(options.password ?? ADMIN_PASSWORD));
    const secret = newTotpSecret();
    if (options.withTotp !== false) {
      await repo.updateCredential(user.id, {
        totpSecretEnc: box.seal(secret, user.id),
        totpConfirmedAt: clock.now(),
      });
    }
    return { user, secret };
  }

  async function signInAdmin(emailAddress: string, secret: string, password = ADMIN_PASSWORD) {
    const login = await http()
      .post('/v1/admin/auth/login')
      .send({ email: emailAddress, password })
      .expect(200);
    expect(login.body.next).toBe('totp');
    const res = await http()
      .post('/v1/admin/auth/totp')
      .send({ challengeToken: login.body.challengeToken, code: nextTotp(secret) })
      .expect(200);
    return res.body as Tokens;
  }

  const bearer = (tokens: Tokens) => ({ Authorization: `Bearer ${tokens.accessToken}` });

  return {
    app,
    http,
    clock,
    store,
    cache,
    sms,
    email,
    work,
    runOutbox,
    lastLinkToken,
    box,
    hyderabad,
    lastCode,
    nextTotp,
    signInPhone,
    createStaff,
    createAdmin,
    signInAdmin,
    bearer,
  };
}

export type AuthApp = Awaited<ReturnType<typeof createAuthApp>>;
