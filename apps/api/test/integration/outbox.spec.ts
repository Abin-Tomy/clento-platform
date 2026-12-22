import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { Queue } from 'bullmq';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  inject,
  it,
  vi,
} from 'vitest';
import { APP_CONFIG, ConfigModule } from '../../src/common/config/config.module.js';
import { loadConfig } from '../../src/common/config/config.js';
import { OUTBOX_CATALOGUE, outboxJobId } from '../../src/outbox/outbox.catalogue.js';
import { type OutboxEvent, OutboxHandler } from '../../src/outbox/outbox.handler.js';
import { OutboxQueue } from '../../src/outbox/outbox.queue.js';
import { OutboxRelay } from '../../src/outbox/outbox.relay.js';
import { OutboxService } from '../../src/outbox/outbox.service.js';
import { OutboxWorkerModule } from '../../src/outbox/outbox.worker.module.js';
import { PrismaModule } from '../../src/prisma/prisma.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

/*
 * The outbox against a real PostgreSQL (clento_test) and the real queue Redis: every raw query in
 * OutboxRelay, and what docs/decisions/0003, rule 4 promises. Redis database 15 keeps a worker
 * running on this machine from taking the test's jobs.
 */

const CATALOGUE = { 'test.happened': ['send-one', 'send-two'], 'test.single': ['send-one'] };
/** A time when every queued row is due for a recheck; a later day after each recheck. */
const day = (n: number) => new Date(Date.now() + n * 24 * 3_600_000);

function redisUrl(): string {
  const url = new URL(process.env.QUEUE_REDIS_URL ?? '');
  url.pathname = '/15';
  return url.toString();
}

const config = (overrides: Record<string, string> = {}) =>
  loadConfig({
    ...process.env,
    DATABASE_URL: inject('testDatabaseUrl'),
    QUEUE_REDIS_URL: redisUrl(),
    OUTBOX_POLL_MS: '50',
    OUTBOX_ATTEMPTS: '2',
    OUTBOX_BACKOFF_MS: '10',
    OUTBOX_MAX_ROUNDS: '2',
    ...overrides,
  });

const seen: { handler: string; event: OutboxEvent }[] = [];
let behave: Record<string, (event: OutboxEvent) => Promise<void>> = {};

abstract class Recording extends OutboxHandler {
  async handle(event: OutboxEvent): Promise<void> {
    seen.push({ handler: this.name, event });
    await behave[this.name]?.(event);
  }
}
@Injectable()
class SendOne extends Recording {
  readonly name = 'send-one';
}
@Injectable()
class SendTwo extends Recording {
  readonly name = 'send-two';
}

describe('outbox', () => {
  let prisma: PrismaService;
  let raw: Queue;
  const started: TestingModule[] = [];

  async function worker(overrides: Record<string, string> = {}): Promise<TestingModule> {
    const module = await Test.createTestingModule({
      imports: [ConfigModule, PrismaModule, OutboxWorkerModule],
      providers: [SendOne, SendTwo],
    })
      .overrideProvider(APP_CONFIG)
      .useValue(config(overrides))
      .overrideProvider(OUTBOX_CATALOGUE)
      .useValue(CATALOGUE)
      .compile();
    started.push(module);
    return module;
  }

  const write = (module: TestingModule, type = 'test.happened') =>
    prisma.$transaction((tx) =>
      module.get(OutboxService).add(tx, { type, payload: { orderId: randomUUID() } }),
    );
  const deliveries = (eventId: string) =>
    prisma.outboxDelivery.findMany({ where: { eventId }, orderBy: { handler: 'asc' } });
  const statuses = async (eventId: string) => (await deliveries(eventId)).map((d) => d.status);
  const failedJobs = () =>
    vi.waitFor(async () => expect(await raw.getFailedCount()).toBe(1), { timeout: 5_000 });

  beforeAll(() => {
    prisma = new PrismaService(config());
    raw = new Queue('outbox', { connection: { url: redisUrl() } });
  });

  afterAll(async () => {
    await raw.close();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    seen.length = 0;
    behave = {};
    await raw.obliterate({ force: true });
    await prisma.$executeRaw`TRUNCATE outbox_deliveries, outbox_events`;
  });

  afterEach(async () => {
    for (const module of started.splice(0)) await module.close();
    vi.restoreAllMocks();
  });

  it('saves the event with its record or not at all, and refuses an unknown event', async () => {
    const module = await worker();
    const outbox = module.get(OutboxService);
    await expect(
      prisma.$transaction(async (tx) => {
        await outbox.add(tx, { type: 'test.happened', payload: {} });
        throw new Error('the order could not be saved');
      }),
    ).rejects.toThrow('could not be saved');
    expect(await prisma.outboxEvent.count()).toBe(0);
    await expect(write(module, 'test.unknown')).rejects.toThrow('not in outbox.catalogue.ts');
    expect(await statuses(await write(module))).toEqual(['pending', 'pending']);
  });

  it('runs every handler once and marks each done', async () => {
    const module = await worker();
    await module.init();
    const id = await write(module);
    await vi.waitFor(async () => expect(await statuses(id)).toEqual(['done', 'done']), 5_000);
    expect(seen.map((s) => s.handler).sort()).toEqual(['send-one', 'send-two']);
    expect(seen[0]?.event).toMatchObject({ id, type: 'test.happened' });
    // The job of finished work is gone from Redis.
    expect(await raw.getJob(outboxJobId(id, 'send-one'))).toBeUndefined();
  });

  it('never queues a row twice with two relays running at once', async () => {
    const [a, b] = [await worker(), await worker()];
    for (let i = 0; i < 30; i++) await write(a);
    const counts = await Promise.all([a, b, a, b].map((module) => module.get(OutboxRelay).relay()));
    expect(counts.reduce((sum, n) => sum + n, 0)).toBe(60);
    expect(await raw.getWaitingCount()).toBe(60);
    expect(await prisma.outboxDelivery.count({ where: { status: 'pending' } })).toBe(0);
  });

  it('retries one failing handler without repeating the other', async () => {
    let failures = 1;
    behave['send-two'] = () =>
      failures-- > 0 ? Promise.reject(new Error('SMS provider down')) : Promise.resolve();
    const module = await worker();
    await module.init();
    const id = await write(module);
    await vi.waitFor(async () => expect(await statuses(id)).toEqual(['done', 'done']), 5_000);
    expect(seen.filter((s) => s.handler === 'send-one')).toHaveLength(1);
    expect(seen.filter((s) => s.handler === 'send-two')).toHaveLength(2);
  });

  it('retries a job that used up its attempts, then gives up with an alert', async () => {
    behave['send-one'] = () => Promise.reject(new Error('SMS provider down'));
    const module = await worker();
    await module.init();
    const relay = module.get(OutboxRelay);
    const id = await write(module, 'test.single');
    await failedJobs();
    expect(seen).toHaveLength(2);

    // Round one failed: the same job runs again with all its attempts.
    await relay.recheck(day(1));
    await vi.waitFor(() => expect(seen).toHaveLength(4), 5_000);
    await failedJobs();
    expect((await deliveries(id))[0]).toMatchObject({
      status: 'queued',
      rounds: 1,
      lastError: 'SMS provider down',
    });

    // Round two is the last.
    const error = vi.spyOn(Logger.prototype, 'error');
    await relay.recheck(day(2));
    expect((await deliveries(id))[0]).toMatchObject({ status: 'failed', rounds: 2 });
    expect(error).toHaveBeenCalledWith(
      expect.objectContaining({ alert: 'outbox-failed', eventId: id, handler: 'send-one' }),
      expect.any(String),
    );

    // Someone fixed the cause and set the row back: it goes out.
    behave = {};
    await prisma.outboxDelivery.updateMany({ data: { status: 'pending', rounds: 0 } });
    await vi.waitFor(async () => expect(await statuses(id)).toEqual(['done']), 5_000);
  });

  it('loses nothing when the queue Redis is wiped', async () => {
    const module = await worker();
    const relay = module.get(OutboxRelay);
    const id = await write(module);
    await relay.relay();
    await raw.obliterate({ force: true });
    expect(await raw.getWaitingCount()).toBe(0);

    expect(await relay.recheck()).toBe(0); // Not due yet.
    expect(await relay.recheck(day(1))).toBe(2);
    expect(await raw.getWaitingCount()).toBe(2);
    // Still waiting: queued once, not twice.
    expect(await relay.recheck(day(2))).toBe(2);
    expect(await raw.getWaitingCount()).toBe(2);
    expect(await statuses(id)).toEqual(['queued', 'queued']);
  });

  it('keeps rows in the outbox while the queue Redis is down', async () => {
    const module = await worker({ QUEUE_REDIS_URL: 'redis://127.0.0.1:1' });
    const id = await write(module);
    await expect(module.get(OutboxRelay).relay()).rejects.toThrow();
    expect(await statuses(id)).toEqual(['pending', 'pending']);
  }, 15_000);

  it('skips finished work, and leaves work it does not know for a newer worker', async () => {
    const module = await worker();
    await module.init();
    const id = await write(module, 'test.single');
    await vi.waitFor(async () => expect(await statuses(id)).toEqual(['done']), 5_000);
    await module.get(OutboxRelay).handle({ eventId: id, handler: 'send-one' });
    expect(seen).toHaveLength(1);

    const { id: newer } = await prisma.outboxEvent.create({
      data: { type: 'test.newer', payload: {}, deliveries: { create: { handler: 'send-one' } } },
    });
    await module.get(OutboxRelay).relay();
    expect(await statuses(newer)).toEqual(['pending']);
  });

  it('finishes the work in hand before it stops', async () => {
    let begun = false;
    behave['send-one'] = async () => {
      begun = true;
      await new Promise((resolve) => setTimeout(resolve, 500));
    };
    const module = await worker();
    await module.init();
    const id = await write(module, 'test.single');
    await vi.waitFor(() => expect(begun).toBe(true), 5_000);
    await module.close();
    started.length = 0;
    expect(await statuses(id)).toEqual(['done']);
  });

  it('does not start when the catalogue and the handlers differ', async () => {
    const module = await Test.createTestingModule({
      imports: [ConfigModule, PrismaModule, OutboxWorkerModule],
      providers: [SendOne],
    })
      .overrideProvider(APP_CONFIG)
      .useValue(config())
      .overrideProvider(OUTBOX_CATALOGUE)
      .useValue(CATALOGUE)
      .compile();
    await expect(module.init()).rejects.toThrow('No handler: send-two');
    await module.get(OutboxQueue).close();
    await module.get(PrismaService).$disconnect();
  });
});
