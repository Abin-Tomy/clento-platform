import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const APP_ENVS = ['local', 'test', 'staging', 'production'] as const;
export type AppEnv = (typeof APP_ENVS)[number];

export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

/** Settings shared by the HTTP API (main.ts) and the workers (worker.ts). */
export interface AppConfig {
  appEnv: AppEnv;
  /** HTTP port of the API. Not used by the workers. */
  port: number;
  logLevel: LogLevel;
  databaseUrl: string;
  /** Cache Redis (allkeys-lru): cache, login rate limits, live updates. API only. */
  cacheRedisUrl: string;
  /** Queue Redis (noeviction): BullMQ. API adds jobs, workers process them. */
  queueRedisUrl: string;
  /** File the worker touches on every heartbeat; its ECS health check reads it. */
  workerHeartbeatFile: string;
  /** How often the worker touches the heartbeat file, in milliseconds. */
  workerHeartbeatIntervalMs: number;
}

export class ConfigError extends Error {
  constructor(readonly problems: string[]) {
    super(`Invalid configuration:\n- ${problems.join('\n- ')}`);
    this.name = 'ConfigError';
  }
}

type Env = Record<string, string | undefined>;

/**
 * Reads and checks every setting at start-up, so a missing or malformed variable stops the
 * process at once with a list of what is wrong. Messages name the variable, never its value,
 * because values can be secrets.
 */
export function loadConfig(env: Env): AppConfig {
  const problems: string[] = [];

  const text = (name: string): string | undefined => {
    const value = env[name]?.trim();
    return value === undefined || value === '' ? undefined : value;
  };

  const required = (name: string): string => {
    const value = text(name);
    if (value === undefined) problems.push(`${name} is required`);
    return value ?? '';
  };

  const oneOf = <T extends string>(name: string, allowed: readonly T[], fallback: T): T => {
    const value = text(name) ?? fallback;
    if (!(allowed as readonly string[]).includes(value)) {
      problems.push(`${name} must be one of: ${allowed.join(', ')}`);
      return fallback;
    }
    return value as T;
  };

  const integer = (name: string, fallback: number, min: number, max: number): number => {
    const value = text(name);
    if (value === undefined) return fallback;
    if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > max) {
      problems.push(`${name} must be a whole number from ${min} to ${max}`);
      return fallback;
    }
    return Number(value);
  };

  const url = (name: string, protocols: readonly string[]): string => {
    const value = required(name);
    if (value === '') return value;
    let protocol: string;
    try {
      protocol = new URL(value).protocol;
    } catch {
      problems.push(`${name} is not a valid URL`);
      return value;
    }
    if (!protocols.includes(protocol)) {
      problems.push(`${name} must start with ${protocols.map((p) => `${p}//`).join(' or ')}`);
    }
    return value;
  };

  const config: AppConfig = {
    appEnv: oneOf('APP_ENV', APP_ENVS, 'local'),
    port: integer('PORT', 3001, 1, 65_535),
    logLevel: oneOf('LOG_LEVEL', LOG_LEVELS, 'info'),
    databaseUrl: url('DATABASE_URL', ['postgresql:', 'postgres:']),
    cacheRedisUrl: url('CACHE_REDIS_URL', ['redis:', 'rediss:']),
    queueRedisUrl: url('QUEUE_REDIS_URL', ['redis:', 'rediss:']),
    workerHeartbeatFile: text('WORKER_HEARTBEAT_FILE') ?? join(tmpdir(), 'clento-worker-heartbeat'),
    workerHeartbeatIntervalMs: integer('WORKER_HEARTBEAT_INTERVAL_MS', 10_000, 1_000, 60_000),
  };

  if (
    config.cacheRedisUrl !== '' &&
    config.cacheRedisUrl === config.queueRedisUrl &&
    (config.appEnv === 'staging' || config.appEnv === 'production')
  ) {
    problems.push(
      'CACHE_REDIS_URL and QUEUE_REDIS_URL must point at different Redis instances (docs/decisions/0003, rule 6)',
    );
  }

  if (problems.length > 0) throw new ConfigError(problems);
  return config;
}
