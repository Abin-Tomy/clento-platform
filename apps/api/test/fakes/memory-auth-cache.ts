import {
  AuthCache,
  CacheUnavailable,
  type RateResult,
  type RateRule,
} from '../../src/modules/auth/store/auth-cache.js';
import type { FakeClock } from './fake-clock.js';

/** The cache Redis in memory, with expiry on the fake clock and a switch to make it "down". */
export class MemoryAuthCache extends AuthCache {
  down = false;
  private readonly store = new Map<string, { value: string; expiresAt: number }>();

  constructor(private readonly clock: FakeClock) {
    super();
  }

  clear(): void {
    this.store.clear();
  }

  consume(rules: RateRule[]): Promise<RateResult> {
    return this.run(rules, true);
  }

  check(rules: RateRule[]): Promise<RateResult> {
    return this.run(rules, false);
  }

  getJson<T>(key: string): Promise<T | undefined> {
    this.assertUp();
    const entry = this.live(key);
    return Promise.resolve(entry === undefined ? undefined : (JSON.parse(entry.value) as T));
  }

  setJson(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    this.assertUp();
    this.store.set(key, {
      value: JSON.stringify(value),
      expiresAt: this.now() + ttlSeconds * 1000,
    });
    return Promise.resolve();
  }

  async setJsonIfAbsent(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    this.assertUp();
    if (this.live(key) === undefined) await this.setJson(key, value, ttlSeconds);
  }

  delete(...keys: string[]): Promise<boolean> {
    this.assertUp();
    const existed = keys[0] !== undefined && this.live(keys[0]) !== undefined;
    for (const key of keys) this.store.delete(key);
    return Promise.resolve(existed);
  }

  private run(rules: RateRule[], count: boolean): Promise<RateResult> {
    this.assertUp();
    let waitMs = 0;
    for (const rule of rules) {
      const entry = this.live(rule.key);
      if (entry && Number(entry.value) >= rule.limit)
        waitMs = Math.max(waitMs, entry.expiresAt - this.now());
    }
    if (waitMs > 0)
      return Promise.resolve({ allowed: false, retryAfterSeconds: Math.ceil(waitMs / 1000) });
    if (count) {
      for (const rule of rules) {
        const entry = this.live(rule.key);
        if (entry) entry.value = String(Number(entry.value) + 1);
        else
          this.store.set(rule.key, {
            value: '1',
            expiresAt: this.now() + rule.windowSeconds * 1000,
          });
      }
    }
    return Promise.resolve({ allowed: true, retryAfterSeconds: 1 });
  }

  private live(key: string) {
    const entry = this.store.get(key);
    if (entry && entry.expiresAt <= this.now()) {
      this.store.delete(key);
      return undefined;
    }
    return entry;
  }

  private now(): number {
    return this.clock.now().getTime();
  }

  private assertUp(): void {
    if (this.down) throw new CacheUnavailable(new Error('down (test)'));
  }
}
