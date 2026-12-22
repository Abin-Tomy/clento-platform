'use server';

import { cookies } from 'next/headers';
import { RedirectType, redirect } from 'next/navigation';
import QRCode from 'qrcode';
import type { ActionResult, AuthenticatorSetup, SignInNext } from '@/types/actions';
import { anonymous, api, authed, call } from '../api/client';
import {
  CHALLENGE_COOKIE,
  KEEP_COOKIE,
  SESSION_COOKIE_NAMES,
  apiBaseUrl,
  challengeCookie,
  keepCookie,
  sessionCookies,
  type CookieToSet,
} from '../api/session';
import { safeNextPath } from '../authRules';
import { MOCK_MODE, failed, ok, refused, text } from './result';

/*
 * Admin sign-in (docs/routes/login-and-roles.md, Admin sign-in): email and password, then the
 * authenticator code, or its set-up the first time. The first step's challenge token and the
 * session tokens go into httpOnly cookies here, so the browser never holds a token.
 */

const NO_CHALLENGE = refused(
  'CHALLENGE_INVALID',
  'That took too long. Start again from your email and password.',
);

async function setCookies(list: CookieToSet[]) {
  const jar = await cookies();
  for (const c of list) jar.set(c.name, c.value, c.options);
}

/** Remember me was ticked at the first step of this sign-in. */
async function keep(): Promise<boolean> {
  return (await cookies()).has(KEEP_COOKIE);
}

async function challenge(): Promise<string | null> {
  return (await cookies()).get(CHALLENGE_COOKIE)?.value ?? null;
}

/**
 * Step 1. In mock mode nothing is checked and the person goes straight in ('done'). Remember me
 * asks the API for the longer session (7 days instead of 12 hours) and keeps the sign-in after
 * the browser closes; without it, closing the browser signs out (src/lib/data/api/session.ts).
 */
export async function signIn(input: {
  email: string;
  password: string;
  remember: boolean;
}): Promise<ActionResult<SignInNext>> {
  const email = text(input.email).trim();
  const remember = input.remember === true;
  if (!apiBaseUrl()) return ok('done');
  try {
    const res = await call(
      api().POST('/v1/admin/auth/login', {
        ...anonymous,
        body: { email, password: text(input.password), remember },
      }),
      { signIn: true },
    );
    await setCookies([challengeCookie(res.challengeToken)]);
    if (remember) await setCookies([keepCookie()]);
    else (await cookies()).delete(KEEP_COOKIE);
    return ok(res.next);
  } catch (error) {
    return failed(error);
  }
}

/**
 * Remember me was ticked for this session: a dashboard tab opened afresh keeps it (TabSession).
 * Mock mode has no session to end, so it answers true.
 */
export async function isSessionRemembered(): Promise<boolean> {
  if (!apiBaseUrl()) return true;
  return keep();
}

/** Step 2: an authenticator code or a recovery code. Opens `next` once signed in. */
export async function verifySignInCode(input: {
  code?: string;
  recoveryCode?: string;
  next?: string;
}): Promise<ActionResult> {
  if (!apiBaseUrl()) return MOCK_MODE;
  const challengeToken = await challenge();
  if (!challengeToken) return NO_CHALLENGE;
  const body = input.recoveryCode
    ? { challengeToken, recoveryCode: text(input.recoveryCode).trim() }
    : { challengeToken, code: text(input.code).replace(/\s/g, '') };
  try {
    const tokens = await call(api().POST('/v1/admin/auth/totp', { ...anonymous, body }), {
      signIn: true,
    });
    await setCookies(sessionCookies(tokens, await keep()));
    (await cookies()).delete(CHALLENGE_COOKIE);
  } catch (error) {
    return failed(error);
  }
  redirect(safeNextPath(input.next));
}

/** First sign-in (or after a reset): a new authenticator secret, as a QR code and as text. */
export async function startAuthenticatorSetup(): Promise<ActionResult<AuthenticatorSetup>> {
  if (!apiBaseUrl()) return MOCK_MODE;
  const challengeToken = await challenge();
  if (!challengeToken) return NO_CHALLENGE;
  try {
    const res = await call(
      api().POST('/v1/admin/auth/totp/setup', { ...anonymous, body: { challengeToken } }),
      { signIn: true },
    );
    const qrDataUrl = await QRCode.toDataURL(res.otpauthUrl, { margin: 1, width: 192 });
    return ok({ qrDataUrl, secret: res.secret });
  } catch (error) {
    return failed(error);
  }
}

/** The first code from the new authenticator: signs in and returns the ten recovery codes. */
export async function confirmAuthenticatorSetup(input: {
  code: string;
}): Promise<ActionResult<string[]>> {
  if (!apiBaseUrl()) return MOCK_MODE;
  const challengeToken = await challenge();
  if (!challengeToken) return NO_CHALLENGE;
  try {
    const res = await call(
      api().POST('/v1/admin/auth/totp/setup/confirm', {
        ...anonymous,
        body: { challengeToken, code: text(input.code).replace(/\s/g, '') },
      }),
      { signIn: true },
    );
    await setCookies(sessionCookies(res, await keep()));
    (await cookies()).delete(CHALLENGE_COOKIE);
    return ok(res.recoveryCodes);
  } catch (error) {
    return failed(error);
  }
}

/** Ends this session at the API (best effort), forgets the cookies and opens /login. */
export async function signOut(): Promise<void> {
  if (apiBaseUrl()) {
    // Not through call(): an ended session must not stop the cookies being cleared.
    await authed()
      .then((options) => api().POST('/v1/admin/auth/logout', options))
      .catch(() => undefined);
    const jar = await cookies();
    for (const name of SESSION_COOKIE_NAMES) jar.delete(name);
  }
  // Replaces the page signed out of, so Back does not return to it.
  redirect('/login', RedirectType.replace);
}

/** Emails a reset link. The API answers the same whether or not the email is known. */
export async function requestPasswordReset(input: { email: string }): Promise<ActionResult> {
  if (!apiBaseUrl()) return MOCK_MODE;
  try {
    await call(
      api().POST('/v1/admin/auth/password-reset', {
        ...anonymous,
        body: { email: text(input.email).trim() },
      }),
      { signIn: true },
    );
    return ok(null);
  } catch (error) {
    return failed(error);
  }
}

/** A new password from the emailed link. Ends every session of that person. */
export async function resetPassword(input: {
  token: string;
  password: string;
}): Promise<ActionResult> {
  if (!apiBaseUrl()) return MOCK_MODE;
  try {
    await call(
      api().POST('/v1/admin/auth/password-reset/confirm', {
        ...anonymous,
        body: { token: text(input.token), password: text(input.password) },
      }),
      { signIn: true },
    );
    return ok(null);
  } catch (error) {
    return failed(error);
  }
}

/** Accepts an invite with a name and password; the authenticator set-up comes next. */
export async function acceptInvite(input: {
  token: string;
  name: string;
  password: string;
}): Promise<ActionResult<SignInNext>> {
  if (!apiBaseUrl()) return MOCK_MODE;
  try {
    const res = await call(
      api().POST('/v1/admin/auth/invites/{token}/accept', {
        ...anonymous,
        params: { path: { token: text(input.token) } },
        body: { name: text(input.name).trim(), password: text(input.password) },
      }),
      { signIn: true },
    );
    await setCookies([challengeCookie(res.challengeToken)]);
    // A new account's first session is not remembered.
    (await cookies()).delete(KEEP_COOKIE);
    return ok(res.next);
  } catch (error) {
    return failed(error);
  }
}
