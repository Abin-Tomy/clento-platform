import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from './config.js';

const valid = {
  DATABASE_URL: 'postgresql://clento:secret@localhost:5432/clento',
  CACHE_REDIS_URL: 'redis://localhost:6379',
  QUEUE_REDIS_URL: 'redis://localhost:6380',
};

function problemsOf(env: Record<string, string | undefined>): string[] {
  try {
    loadConfig(env);
  } catch (err) {
    if (err instanceof ConfigError) return err.problems;
    throw err;
  }
  return [];
}

describe('loadConfig', () => {
  it('applies defaults', () => {
    const config = loadConfig(valid);
    expect(config).toMatchObject({
      appEnv: 'local',
      port: 3001,
      logLevel: 'info',
      workerHeartbeatIntervalMs: 10_000,
    });
  });

  it('lists every missing variable at once', () => {
    expect(problemsOf({})).toEqual([
      'DATABASE_URL is required',
      'CACHE_REDIS_URL is required',
      'QUEUE_REDIS_URL is required',
    ]);
  });

  it('never puts a value in a message, because values can be secrets', () => {
    const problems = problemsOf({ ...valid, DATABASE_URL: 'mysql://user:hunter2@db/clento' });
    expect(problems).toEqual(['DATABASE_URL must start with postgresql:// or postgres://']);
    expect(problems.join(' ')).not.toContain('hunter2');
  });

  it('refuses bad numbers and unknown choices', () => {
    expect(problemsOf({ ...valid, PORT: '80a', APP_ENV: 'prod', LOG_LEVEL: 'loud' })).toEqual([
      'APP_ENV must be one of: local, test, staging, production',
      'PORT must be a whole number from 1 to 65535',
      'LOG_LEVEL must be one of: fatal, error, warn, info, debug, trace, silent',
    ]);
  });

  it('allows one Redis for both clients locally but not on AWS', () => {
    const shared = { ...valid, QUEUE_REDIS_URL: valid.CACHE_REDIS_URL };
    expect(problemsOf(shared)).toEqual([]);
    expect(problemsOf({ ...shared, APP_ENV: 'production' })).toHaveLength(1);
  });
});
