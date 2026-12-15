import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CacheRedis, QueueRedis } from '../redis/redis.module.js';

export type Dependency = 'postgres' | 'cacheRedis' | 'queueRedis';
export type DependencyState = 'up' | 'down';

const CHECK_TIMEOUT_MS = 2_000;

async function within<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** Checks each dependency the API needs, each with a short time limit. */
@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheRedis,
    private readonly queue: QueueRedis,
  ) {}

  async check(): Promise<Record<Dependency, DependencyState>> {
    const probes: Record<Dependency, () => Promise<unknown>> = {
      // Tagged template: parameterised by Prisma (docs/decisions/0001). Tested against a real
      // PostgreSQL in test/integration.
      postgres: () => this.prisma.$queryRaw`SELECT 1`,
      cacheRedis: () => this.cache.client.ping(),
      queueRedis: () => this.queue.client.ping(),
    };
    const names = Object.keys(probes) as Dependency[];
    const results = await Promise.allSettled(
      names.map((name) => within(probes[name](), CHECK_TIMEOUT_MS)),
    );
    return Object.fromEntries(
      names.map((name, i) => [name, results[i]?.status === 'fulfilled' ? 'up' : 'down']),
    ) as Record<Dependency, DependencyState>;
  }
}
