import type { ApiSchemas } from '@clento/api-client';
import { SIGN_IN_ENABLED } from '@/config/access';

/*
 * Where the dashboard keeps an admin's session (docs/routes/login-and-roles.md, Tokens and
 * sessions): the Next.js server holds both tokens in its own httpOnly cookies and calls the API
 * with the bearer token. The browser never sees a token. Used by src/proxy.ts, the server
 * actions and src/lib/data/api/client.ts, so nothing here may be server-only.
 */

export const ACCESS_COOKIE = 'clento_at';
export const REFRESH_COOKIE = 'clento_rt';
/** The first sign-in step's token, for the authenticator step only (5 minutes, one use). */
export const CHALLENGE_COOKIE = 'clento_ch';
/**
 * Set when Remember me was ticked: the refresh cookie then lasts as long as the session (7 days).
 * Without it the refresh cookie has no expiry, so the browser drops it when it closes, and the
 * next visit asks for sign-in (the proxy also refuses an access cookie without a refresh cookie).
 * Holds no secret.
 */
export const KEEP_COOKIE = 'clento_keep';
/** Development only: which run of the dev server issued the session (devServerRun). */
export const DEV_RUN_COOKIE = 'clento_dev_run';
/** Every cookie of a signed-in (or signing-in) admin: cleared together when the session ends. */
export const SESSION_COOKIE_NAMES = [
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  CHALLENGE_COOKIE,
  KEEP_COOKIE,
  DEV_RUN_COOKIE,
] as const;

/**
 * Development only (next dev): an id for this run of the dev server, the same in the proxy and
 * the server actions (one process) and new at each restart, so re-running `npm run dev` asks for
 * sign-in again. null in production, where a restart or deploy never signs anyone out.
 */
export function devServerRun(): string | null {
  if (process.env.NODE_ENV !== 'development') return null;
  return `${process.pid}-${Math.round(performance.timeOrigin)}`;
}

/** The access cookie ends this long before the token does, so a request never carries a token
 *  that expires on its way to the API; the proxy refreshes instead. */
const ACCESS_EARLY_MS = 30_000;
const CHALLENGE_SECONDS = 5 * 60;

/**
 * The API's base URL, or null for mock mode (CLENTO_API_URL unset): then every screen reads
 * src/mocks and there is no sign-in. Read at build time and at run time, so set it for both.
 * Also null while sign-in is switched off (src/config/access.ts): nothing real shows without it.
 */
export function apiBaseUrl(): string | null {
  if (!SIGN_IN_ENABLED) return null;
  const raw = process.env.CLENTO_API_URL?.trim();
  return raw ? raw.replace(/\/+$/, '') : null;
}

export type TokenPair = ApiSchemas['TokenPair'];

export interface CookieToSet {
  name: string;
  value: string;
  options: {
    httpOnly: true;
    sameSite: 'lax';
    secure: boolean;
    path: '/';
    maxAge?: number;
    expires?: Date;
  };
}

function base() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  } as const;
}

/**
 * The session cookies for a token pair from sign-in or refresh. keep (Remember me): the refresh
 * cookie and the keep marker last until the session ends; otherwise the refresh cookie ends when
 * the browser closes. The access cookie always ends with its 15-minute token.
 */
export function sessionCookies(tokens: TokenPair, keep: boolean, now = Date.now()): CookieToSet[] {
  const accessMs = Date.parse(tokens.accessTokenExpiresAt) - now - ACCESS_EARLY_MS;
  const sessionEnd = new Date(tokens.refreshTokenExpiresAt);
  const cookies: CookieToSet[] = [
    {
      name: ACCESS_COOKIE,
      value: tokens.accessToken,
      options: { ...base(), maxAge: Math.max(1, Math.floor(accessMs / 1000)) },
    },
    {
      name: REFRESH_COOKIE,
      value: tokens.refreshToken,
      options: keep ? { ...base(), expires: sessionEnd } : base(),
    },
  ];
  const run = devServerRun();
  if (run) cookies.push({ name: DEV_RUN_COOKIE, value: run, options: base() });
  if (keep)
    cookies.push({ name: KEEP_COOKIE, value: '1', options: { ...base(), expires: sessionEnd } });
  return cookies;
}

/** Remember me at the first sign-in step, carried to the step that receives the tokens. */
export function keepCookie(): CookieToSet {
  return { name: KEEP_COOKIE, value: '1', options: { ...base(), maxAge: CHALLENGE_SECONDS } };
}

export function challengeCookie(challengeToken: string): CookieToSet {
  return {
    name: CHALLENGE_COOKIE,
    value: challengeToken,
    options: { ...base(), maxAge: CHALLENGE_SECONDS },
  };
}
