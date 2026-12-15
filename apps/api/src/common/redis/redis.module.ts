import { Global, Inject, Injectable, Logger, Module, type OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { APP_CONFIG } from '../config/config.module.js';
import type { AppConfig } from '../config/config.js';

/**
 * Two Redis instances, two clients (docs/decisions/0003, rule 6):
 *
 * - CacheRedis: cache, login rate limits, live updates. Evicts old keys (allkeys-lru), so
 *   nothing that must survive goes there. API only: CacheRedisModule is imported by AppModule,
 *   never by WorkerModule.
 * - QueueRedis: BullMQ. Never evicts (noeviction). Used by the API to add jobs and by the
 *   workers to process them. BullMQ opens its own connections from the same URL.
 *
 * Both connect on first use, so the process starts while Redis is still coming up.
 */
function createClient(url: string, name: string): Redis {
  const client = new Redis(url, {
    connectionName: `clento-${name}`,
    lazyConnect: true,
    // A command fails after a few reconnect attempts instead of waiting forever.
    maxRetriesPerRequest: 3,
    connectTimeout: 5_000,
  });

  // Without an 'error' listener ioredis prints every failed reconnect to stderr. Log through
  // the JSON logger instead, once per kind of failure rather than on every retry.
  const logger = new Logger(`Redis:${name}`);
  let lastFailure: string | undefined;
  client.on('error', (err: NodeJS.ErrnoException) => {
    const failure = err.code ?? err.message;
    if (failure === lastFailure) return;
    lastFailure = failure;
    logger.warn({ code: err.code }, `Redis ${name} unreachable; retrying`);
  });
  client.on('ready', () => {
    if (lastFailure !== undefined) logger.log(`Redis ${name} reconnected`);
    lastFailure = undefined;
  });
  return client;
}

async function closeClient(client: Redis): Promise<void> {
  if (client.status === 'wait' || client.status === 'end') {
    client.disconnect();
    return;
  }
  try {
    await client.quit();
  } catch {
    client.disconnect();
  }
}

@Injectable()
export class CacheRedis implements OnModuleDestroy {
  readonly client: Redis;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.client = createClient(config.cacheRedisUrl, 'cache');
  }

  onModuleDestroy(): Promise<void> {
    return closeClient(this.client);
  }
}

@Injectable()
export class QueueRedis implements OnModuleDestroy {
  readonly client: Redis;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.client = createClient(config.queueRedisUrl, 'queue');
  }

  onModuleDestroy(): Promise<void> {
    return closeClient(this.client);
  }
}

/** API only. */
@Global()
@Module({ providers: [CacheRedis], exports: [CacheRedis] })
export class CacheRedisModule {}

/** API and workers. */
@Global()
@Module({ providers: [QueueRedis], exports: [QueueRedis] })
export class QueueRedisModule {}
