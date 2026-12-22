import { Injectable } from '@nestjs/common';
import { CacheRedis } from '../../../common/redis/redis.module.js';

/*
 * What the module keeps in the cache Redis (docs/decisions/0003, rule 6): rate-limit counters,
 * pending OTP codes (5 minutes) and cached permissions. All of it may vanish at any time (the
 * cache Redis evicts), and every caller copes: a lost OTP means asking for a new code, a lost
 * counter starts again, and permissions are read from PostgreSQL.
 */

/** At most `limit` hits in a fixed window of `windowSeconds`, counted under `key`. */
export interface RateRule {
  key: string;
  limit: number;
  windowSeconds: number;
}

export interface RateResult {
  allowed: boolean;
  /** When blocked: seconds until the blocking window ends (for Retry-After). */
  retryAfterSeconds: number;
}

/** The cache Redis cannot be reached (or did not answer in time). */
export class CacheUnavailable extends Error {
  constructor(cause?: unknown) {
    super('Cache Redis unavailable', { cause });
    this.name = 'CacheUnavailable';
  }
}

export abstract class AuthCache {
  /**
   * Counts one hit against every rule, all or nothing: when any rule is already at its limit,
   * nothing is counted and the answer says how long to wait.
   */
  abstract consume(rules: RateRule[]): Promise<RateResult>;
  /** Like consume, without counting. */
  abstract check(rules: RateRule[]): Promise<RateResult>;
  abstract getJson<T>(key: string): Promise<T | undefined>;
  abstract setJson(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  /** Like setJson, but leaves a key that is already there (also one holding null) as it is. */
  abstract setJsonIfAbsent(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  /** Deletes the keys; true when the first existed (so one of two racing callers wins). */
  abstract delete(...keys: string[]): Promise<boolean>;
}

// KEYS: one per rule. ARGV: limit and window (ms) per rule, in the same order.
// Checks every rule first; counts only when none is at its limit.
const CONSUME = `
local wait = 0
for i, key in ipairs(KEYS) do
  local limit = tonumber(ARGV[i * 2 - 1])
  local count = tonumber(redis.call('GET', key) or '0')
  if count >= limit then
    local ttl = redis.call('PTTL', key)
    if ttl < 0 then ttl = tonumber(ARGV[i * 2]) end
    if ttl > wait then wait = ttl end
  end
end
if wait > 0 then return {0, wait} end
if ARGV[#ARGV] == 'count' then
  for i, key in ipairs(KEYS) do
    if redis.call('INCR', key) == 1 then redis.call('PEXPIRE', key, ARGV[i * 2]) end
  end
end
return {1, 0}
`;

/** Auth calls fail fast rather than wait for ioredis to reconnect. */
const TIMEOUT_MS = 1_000;

@Injectable()
export class RedisAuthCache extends AuthCache {
  constructor(private readonly redis: CacheRedis) {
    super();
  }

  consume(rules: RateRule[]): Promise<RateResult> {
    return this.run(rules, 'count');
  }

  check(rules: RateRule[]): Promise<RateResult> {
    return this.run(rules, 'check');
  }

  async getJson<T>(key: string): Promise<T | undefined> {
    const value = await this.call(() => this.redis.client.get(key));
    return value === null ? undefined : (JSON.parse(value) as T);
  }

  async setJson(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    await this.call(() => this.redis.client.set(key, JSON.stringify(value), 'EX', ttlSeconds));
  }

  async setJsonIfAbsent(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    await this.call(() =>
      this.redis.client.set(key, JSON.stringify(value), 'EX', ttlSeconds, 'NX'),
    );
  }

  async delete(...keys: string[]): Promise<boolean> {
    if (keys.length === 0) return false;
    const [first, ...rest] = keys as [string, ...string[]];
    const removed = await this.call(() => this.redis.client.del(first));
    if (rest.length > 0) await this.call(() => this.redis.client.del(...rest));
    return removed === 1;
  }

  private async run(rules: RateRule[], mode: 'count' | 'check'): Promise<RateResult> {
    if (rules.length === 0) return { allowed: true, retryAfterSeconds: 0 };
    const args = rules.flatMap((r) => [String(r.limit), String(r.windowSeconds * 1000)]);
    const [allowed, waitMs] = await this.call(
      () =>
        this.redis.client.eval(
          CONSUME,
          rules.length,
          ...rules.map((r) => r.key),
          ...args,
          mode,
        ) as Promise<[number, number]>,
    );
    return { allowed: allowed === 1, retryAfterSeconds: Math.max(1, Math.ceil(waitMs / 1000)) };
  }

  private async call<T>(command: () => Promise<T>): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    try {
      return await Promise.race([
        command(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS);
        }),
      ]);
    } catch (err) {
      throw new CacheUnavailable(err);
    } finally {
      clearTimeout(timer);
    }
  }
}
