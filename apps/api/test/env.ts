import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const TEST_DASHBOARD_SECRET = 'local-only-test-dashboard-secret-0123456';

/** Settings for tests that use fakes instead of PostgreSQL and Redis. Nothing connects to these. */
export function useTestEnv(): { heartbeatFile: string } {
  const heartbeatFile = join(mkdtempSync(join(tmpdir(), 'clento-test-')), 'heartbeat');
  Object.assign(process.env, {
    APP_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgresql://test:test@127.0.0.1:1/test',
    CACHE_REDIS_URL: 'redis://127.0.0.1:1',
    QUEUE_REDIS_URL: 'redis://127.0.0.1:2',
    WORKER_HEARTBEAT_FILE: heartbeatFile,
    JWT_SECRET: 'local-only-test-jwt-secret-0123456789abcdef',
    TOKEN_HASH_KEY: 'local-only-test-token-hash-key-0123456789',
    TOTP_ENCRYPTION_KEY: 'local-only-test-totp-key-0123456789abcdef',
    DASHBOARD_PROXY_SECRET: TEST_DASHBOARD_SECRET,
  });
  return { heartbeatFile };
}

/** Stand-ins for the database and the two Redis clients; each check can be made to fail. */
export function fakeDependencies() {
  const state = { postgres: true, cacheRedis: true, queueRedis: true };
  const answer = (up: boolean) => (up ? Promise.resolve('ok') : Promise.reject(new Error('down')));
  return {
    state,
    prisma: { $queryRaw: () => answer(state.postgres), $disconnect: () => Promise.resolve() },
    cache: {
      client: { ping: () => answer(state.cacheRedis) },
      onModuleDestroy: () => Promise.resolve(),
    },
    queue: {
      client: { ping: () => answer(state.queueRedis) },
      onModuleDestroy: () => Promise.resolve(),
    },
  };
}
