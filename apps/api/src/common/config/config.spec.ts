import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from './config.js';

const valid = {
  DATABASE_URL: 'postgresql://clento:secret@localhost:5432/clento',
  CACHE_REDIS_URL: 'redis://localhost:6379',
  QUEUE_REDIS_URL: 'redis://localhost:6380',
  JWT_SECRET: 'local-only-jwt-0123456789abcdef0123456789',
  TOKEN_HASH_KEY: 'local-only-hash-0123456789abcdef012345678',
  TOTP_ENCRYPTION_KEY: 'local-only-totp-0123456789abcdef01234567',
};

const real = {
  ...valid,
  JWT_SECRET: 'Zq3v8mN1pR6tY0wB4cF7hJ2kL5sX9dG3aE8uI1oP',
  TOKEN_HASH_KEY: 'Hk2Lm9Pq4Rs7Tv0Wx3Yz6Ab1Cd5Ef8Gh2Ij4Kl7',
  TOTP_ENCRYPTION_KEY: 'Mn5Op8Qr1St4Uv7Wx0Yz3Ab6Cd9Ef2Gh5Ij8Kl1',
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
    expect(config.auth).toMatchObject({
      accessTokenTtlSeconds: 900,
      appSessionDays: 90,
      adminSessionHours: 12,
      adminRememberDays: 7,
      smsSender: 'fake',
      emailSender: 'fake',
      smtp: null,
      dashboardUrl: 'http://localhost:3000',
    });
  });

  it('reads the SMTP settings for EMAIL_SENDER=smtp (Gmail)', () => {
    const config = loadConfig({
      ...valid,
      EMAIL_SENDER: 'smtp',
      SMTP_HOST: 'smtp.gmail.com',
      SMTP_USER: 'clento.test@gmail.com',
      SMTP_PASSWORD: 'abcd efgh ijkl mnop',
      EMAIL_FROM: 'Clento <clento.test@gmail.com>',
    });
    expect(config.auth.smtp).toEqual({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      user: 'clento.test@gmail.com',
      password: 'abcdefghijklmnop',
      from: 'Clento <clento.test@gmail.com>',
    });
    expect(
      loadConfig({
        ...valid,
        EMAIL_SENDER: 'smtp',
        SMTP_HOST: 'smtp.gmail.com',
        SMTP_PORT: '465',
        SMTP_USER: 'u@gmail.com',
        SMTP_PASSWORD: 'p',
        EMAIL_FROM: 'u@gmail.com',
      }).auth.smtp?.secure,
    ).toBe(true);
  });

  it('lists the missing SMTP settings, without their values', () => {
    expect(problemsOf({ ...valid, EMAIL_SENDER: 'smtp' })).toEqual([
      'EMAIL_FROM is required',
      'SMTP_HOST is required',
      'SMTP_USER is required',
      'SMTP_PASSWORD is required',
    ]);
    const problems = problemsOf({
      ...valid,
      EMAIL_SENDER: 'smtp',
      SMTP_HOST: 'smtp.gmail.com',
      SMTP_USER: 'u@gmail.com',
      SMTP_PASSWORD: 'hunter2hunter2',
      SMTP_SECURE: 'yes',
      EMAIL_FROM: 'Clento',
    });
    expect(problems).toEqual([
      'SMTP_SECURE must be true or false',
      'EMAIL_FROM must hold an email address, such as Clento <someone@gmail.com>',
    ]);
    expect(problems.join(' ')).not.toContain('hunter2');
  });

  it('ignores SMTP settings unless EMAIL_SENDER=smtp', () => {
    expect(loadConfig({ ...valid, SMTP_HOST: 'smtp.gmail.com' }).auth.smtp).toBeNull();
  });

  it('lists every missing variable at once', () => {
    expect(problemsOf({})).toEqual([
      'DATABASE_URL is required',
      'CACHE_REDIS_URL is required',
      'QUEUE_REDIS_URL is required',
      'JWT_SECRET is required',
      'TOKEN_HASH_KEY is required',
      'TOTP_ENCRYPTION_KEY is required',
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
    const shared = { ...real, QUEUE_REDIS_URL: real.CACHE_REDIS_URL };
    expect(problemsOf(shared)).toEqual([]);
    expect(problemsOf({ ...shared, APP_ENV: 'staging' })).toHaveLength(1);
  });

  it('refuses short secrets and the same value for two of them', () => {
    expect(problemsOf({ ...valid, JWT_SECRET: 'short' })).toEqual([
      'JWT_SECRET must be at least 32 characters',
    ]);
    expect(problemsOf({ ...valid, TOKEN_HASH_KEY: valid.JWT_SECRET })).toEqual([
      'JWT_SECRET, TOKEN_HASH_KEY and TOTP_ENCRYPTION_KEY must all be different',
    ]);
  });

  it('refuses the local placeholder secrets on AWS, and fake senders in production', () => {
    expect(problemsOf({ ...valid, APP_ENV: 'staging' })).toEqual([
      'JWT_SECRET is the local placeholder; set a real secret',
      'TOKEN_HASH_KEY is the local placeholder; set a real secret',
      'TOTP_ENCRYPTION_KEY is the local placeholder; set a real secret',
    ]);
    expect(problemsOf({ ...real, APP_ENV: 'staging' })).toEqual([]);
    expect(problemsOf({ ...real, APP_ENV: 'production' })).toEqual([
      'SMS_SENDER=fake is not allowed in production',
      'EMAIL_SENDER=fake is not allowed in production',
    ]);
  });

  it('never puts a secret in a message', () => {
    const problems = problemsOf({ ...real, APP_ENV: 'production', JWT_SECRET: 'hunter2' });
    expect(problems.join(' ')).not.toContain('hunter2');
  });
});
