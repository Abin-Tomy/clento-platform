import { existsSync, readFileSync } from 'node:fs';
import { Test, type TestingModule } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { CacheRedis, QueueRedis } from '../src/common/redis/redis.module.js';
import { OutboxQueue } from '../src/outbox/outbox.queue.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { WorkerModule } from '../src/worker.module.js';
import { fakeDependencies, useTestEnv } from './env.js';

describe('worker', () => {
  let moduleRef: TestingModule;
  let heartbeatFile: string;
  const deps = fakeDependencies();
  const queue = { process: vi.fn(), close: () => Promise.resolve() };

  beforeAll(async () => {
    ({ heartbeatFile } = useTestEnv());
    moduleRef = await Test.createTestingModule({ imports: [WorkerModule] })
      .overrideProvider(PrismaService)
      .useValue({ ...deps.prisma, $transaction: () => Promise.resolve(0) })
      .overrideProvider(QueueRedis)
      .useValue(deps.queue)
      .overrideProvider(OutboxQueue)
      .useValue(queue)
      .compile();
    moduleRef.enableShutdownHooks();
    await moduleRef.init();
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it('writes its heartbeat file on start', () => {
    expect(existsSync(heartbeatFile)).toBe(true);
    expect(Number.isNaN(Date.parse(readFileSync(heartbeatFile, 'utf8')))).toBe(false);
  });

  it('has a handler for every outbox event, and starts the relay', () => {
    // OutboxRunner refuses to start when the catalogue and the handlers differ.
    expect(queue.process).toHaveBeenCalledOnce();
  });

  it('has the queue Redis but never the cache Redis (docs/decisions/0003, rule 6)', () => {
    expect(moduleRef.get(QueueRedis)).toBeDefined();
    expect(() => moduleRef.get(CacheRedis)).toThrow();
  });
});
