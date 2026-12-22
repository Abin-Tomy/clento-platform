import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const APP_ENVS = ['local', 'test', 'staging', 'production'] as const;
export type AppEnv = (typeof APP_ENVS)[number];

export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

/** How sign-in codes are sent. `fake` logs the code (local only) or keeps it for tests. */
export const SMS_SENDERS = ['fake'] as const;
export type SmsSenderKind = (typeof SMS_SENDERS)[number];

/**
 * How invite and password-reset emails are sent. `fake` logs the link (local only). `smtp` sends
 * through an SMTP server: Gmail with an app password while testing, Amazon SES's SMTP endpoint
 * later (route list, question 7).
 */
export const EMAIL_SENDERS = ['fake', 'smtp'] as const;
export type EmailSenderKind = (typeof EMAIL_SENDERS)[number];

/** The SMTP server for EMAIL_SENDER=smtp. */
export interface SmtpConfig {
  host: string;
  port: number;
  /** TLS from the start (port 465). Otherwise STARTTLS is required (port 587). */
  secure: boolean;
  user: string;
  password: string;
  /** The From header, such as `Clento <someone@gmail.com>`. */
  from: string;
}

/**
 * Placeholder secrets in .env.example start with this. They work on a developer's machine and in
 * tests, and are refused on staging and production.
 */
export const LOCAL_ONLY_SECRET_PREFIX = 'local-only-';

/** Login and roles settings (docs/routes/login-and-roles.md). */
export interface AuthConfig {
  /** Signs access tokens (HS256). At least 32 characters. */
  jwtSecret: string;
  /** Keys the HMAC that stores codes and tokens (OTP, refresh, invite, reset, recovery). */
  tokenHashKey: string;
  /** Encrypts authenticator secrets (AES-256-GCM, key derived with SHA-256). */
  totpEncryptionKey: string;
  accessTokenTtlSeconds: number;
  /** Customer and staff app sessions last this long from the last refresh. */
  appSessionDays: number;
  /** Admin sessions last this long from sign-in... */
  adminSessionHours: number;
  /** ...or this long with Remember me. */
  adminRememberDays: number;
  smsSender: SmsSenderKind;
  emailSender: EmailSenderKind;
  /** Set when emailSender is `smtp`, null otherwise. */
  smtp: SmtpConfig | null;
  /** Base URL of the dashboard, for links in invite and reset emails. */
  dashboardUrl: string;
}

/** The outbox relay and its queue (docs/decisions/0003, rule 4). Used by the workers. */
export interface OutboxConfig {
  /** How often the relay looks for new rows. */
  pollMs: number;
  batchSize: number;
  /** How many jobs one worker handles at once. */
  concurrency: number;
  /** Attempts in one round, and the wait after the first (it doubles). */
  attempts: number;
  backoffMs: number;
  /** A row not done this long after it was queued is looked at again. */
  recheckSeconds: number;
  /** Rounds of attempts before a row is marked failed and an alert is raised. */
  maxRounds: number;
}

/** Settings shared by the HTTP API (main.ts) and the workers (worker.ts). */
export interface AppConfig {
  appEnv: AppEnv;
  /** HTTP port of the API. Not used by the workers. */
  port: number;
  /** Our own proxies in front of the API (1: load balancer; 2: CloudFront too). */
  trustedProxyHops: number;
  /** Proves a client address comes from the dashboard's server; null: such addresses are ignored. */
  dashboardProxySecret: string | null;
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
  auth: AuthConfig;
  outbox: OutboxConfig;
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

  const secret = (name: string): string => {
    const value = required(name);
    if (value !== '' && value.length < 32) problems.push(`${name} must be at least 32 characters`);
    return value;
  };

  const url = (name: string, protocols: readonly string[], fallback?: string): string => {
    const value = fallback === undefined ? required(name) : (text(name) ?? fallback);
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

  const dashboardProxySecret = text('DASHBOARD_PROXY_SECRET') ?? null;
  if (dashboardProxySecret !== null && dashboardProxySecret.length < 32) {
    problems.push('DASHBOARD_PROXY_SECRET must be at least 32 characters');
  }

  const emailSender = oneOf('EMAIL_SENDER', EMAIL_SENDERS, 'fake');

  const smtp = (): SmtpConfig | null => {
    if (emailSender !== 'smtp') return null;
    const port = integer('SMTP_PORT', 587, 1, 65_535);
    const secureText = text('SMTP_SECURE');
    if (secureText !== undefined && secureText !== 'true' && secureText !== 'false') {
      problems.push('SMTP_SECURE must be true or false');
    }
    const from = required('EMAIL_FROM');
    if (from !== '' && !/[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+/.test(from)) {
      problems.push('EMAIL_FROM must hold an email address, such as Clento <someone@gmail.com>');
    }
    return {
      host: required('SMTP_HOST'),
      port,
      secure: secureText === undefined ? port === 465 : secureText === 'true',
      user: required('SMTP_USER'),
      // Gmail shows app passwords in groups of four with spaces; the spaces are not part of it.
      password: (env.SMTP_PASSWORD ?? '').replace(/\s/g, ''),
      from,
    };
  };

  const config: AppConfig = {
    appEnv: oneOf('APP_ENV', APP_ENVS, 'local'),
    port: integer('PORT', 3001, 1, 65_535),
    trustedProxyHops: integer('TRUSTED_PROXY_HOPS', 1, 0, 5),
    dashboardProxySecret,
    logLevel: oneOf('LOG_LEVEL', LOG_LEVELS, 'info'),
    databaseUrl: url('DATABASE_URL', ['postgresql:', 'postgres:']),
    cacheRedisUrl: url('CACHE_REDIS_URL', ['redis:', 'rediss:']),
    queueRedisUrl: url('QUEUE_REDIS_URL', ['redis:', 'rediss:']),
    workerHeartbeatFile: text('WORKER_HEARTBEAT_FILE') ?? join(tmpdir(), 'clento-worker-heartbeat'),
    workerHeartbeatIntervalMs: integer('WORKER_HEARTBEAT_INTERVAL_MS', 10_000, 1_000, 60_000),
    auth: {
      jwtSecret: secret('JWT_SECRET'),
      tokenHashKey: secret('TOKEN_HASH_KEY'),
      totpEncryptionKey: secret('TOTP_ENCRYPTION_KEY'),
      accessTokenTtlSeconds: integer('ACCESS_TOKEN_TTL_SECONDS', 900, 60, 3_600),
      appSessionDays: integer('APP_SESSION_DAYS', 90, 1, 365),
      adminSessionHours: integer('ADMIN_SESSION_HOURS', 12, 1, 24),
      adminRememberDays: integer('ADMIN_REMEMBER_DAYS', 7, 1, 30),
      smsSender: oneOf('SMS_SENDER', SMS_SENDERS, 'fake'),
      emailSender,
      smtp: smtp(),
      dashboardUrl: url('DASHBOARD_URL', ['http:', 'https:'], 'http://localhost:3000'),
    },
    outbox: {
      pollMs: integer('OUTBOX_POLL_MS', 1_000, 50, 60_000),
      batchSize: integer('OUTBOX_BATCH_SIZE', 100, 1, 1_000),
      concurrency: integer('OUTBOX_CONCURRENCY', 10, 1, 100),
      attempts: integer('OUTBOX_ATTEMPTS', 5, 1, 20),
      backoffMs: integer('OUTBOX_BACKOFF_MS', 2_000, 1, 60_000),
      recheckSeconds: integer('OUTBOX_RECHECK_SECONDS', 60, 1, 3_600),
      maxRounds: integer('OUTBOX_MAX_ROUNDS', 10, 1, 100),
    },
  };

  const onAws = config.appEnv === 'staging' || config.appEnv === 'production';
  const { auth } = config;
  const secrets: [string, string][] = [
    ['JWT_SECRET', auth.jwtSecret],
    ['TOKEN_HASH_KEY', auth.tokenHashKey],
    ['TOTP_ENCRYPTION_KEY', auth.totpEncryptionKey],
  ];
  if (dashboardProxySecret !== null) {
    secrets.push(['DASHBOARD_PROXY_SECRET', dashboardProxySecret]);
  }
  if (onAws) {
    // Without it every admin shares the dashboard's address, and one sign-in limit.
    if (dashboardProxySecret === null) problems.push('DASHBOARD_PROXY_SECRET is required');
    for (const [name, value] of secrets) {
      if (value.startsWith(LOCAL_ONLY_SECRET_PREFIX)) {
        problems.push(`${name} is the local placeholder; set a real secret`);
      }
    }
    // Unset, it falls back to localhost, and every invite and reset link would be dead.
    if (/^https?:\/\/(localhost|127\.0\.0\.1)([:/]|$)/i.test(auth.dashboardUrl)) {
      problems.push('DASHBOARD_URL must be the address people open the dashboard at');
    }
  }
  if (
    new Set(secrets.map(([, v]) => v).filter((v) => v !== '')).size <
    secrets.filter(([, v]) => v !== '').length
  ) {
    problems.push(`${secrets.map(([name]) => name).join(', ')} must all be different`);
  }
  if (auth.smtp && auth.smtp.password === '') problems.push('SMTP_PASSWORD is required');

  if (config.appEnv === 'production') {
    if (auth.smsSender === 'fake') problems.push('SMS_SENDER=fake is not allowed in production');
    if (auth.emailSender === 'fake')
      problems.push('EMAIL_SENDER=fake is not allowed in production');
  }

  if (config.cacheRedisUrl !== '' && config.cacheRedisUrl === config.queueRedisUrl && onAws) {
    problems.push(
      'CACHE_REDIS_URL and QUEUE_REDIS_URL must point at different Redis instances (docs/decisions/0003, rule 6)',
    );
  }

  if (problems.length > 0) throw new ConfigError(problems);
  return config;
}

/** Settings read only by the seed command (src/seed.ts), never by the API or the workers. */
export interface SeedConfig {
  superAdminEmail: string;
  superAdminName: string;
  superAdminPassword: string;
}

export function loadSeedConfig(env: Env, appEnv: AppEnv): SeedConfig {
  const problems: string[] = [];
  const value = (name: string) => env[name]?.trim() ?? '';
  const config: SeedConfig = {
    superAdminEmail: value('SEED_SUPER_ADMIN_EMAIL').toLowerCase(),
    superAdminName: value('SEED_SUPER_ADMIN_NAME') || 'Super Admin',
    superAdminPassword: env.SEED_SUPER_ADMIN_PASSWORD ?? '',
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.superAdminEmail)) {
    problems.push('SEED_SUPER_ADMIN_EMAIL must be an email address');
  }
  if (config.superAdminPassword === '') problems.push('SEED_SUPER_ADMIN_PASSWORD is required');
  if (
    (appEnv === 'staging' || appEnv === 'production') &&
    config.superAdminPassword.startsWith(LOCAL_ONLY_SECRET_PREFIX)
  ) {
    problems.push('SEED_SUPER_ADMIN_PASSWORD is the local placeholder; set a real one');
  }
  if (problems.length > 0) throw new ConfigError(problems);
  return config;
}
