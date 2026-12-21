import 'server-only';
import type { ActionResult } from '@/types/actions';
import { ApiFailure } from '../api/client';

/* Shared by the server actions: API failures become a result the form can show. */

export function ok<T>(value: T): ActionResult<T> {
  return { ok: true, value };
}

/** An ApiFailure as a result; anything else (a redirect, a bug) is thrown on. */
export function failed(error: unknown): ActionResult<never> {
  if (!(error instanceof ApiFailure)) throw error;
  const fields = error.fields.length
    ? Object.fromEntries(error.fields.map((f) => [f.field, f.message]))
    : undefined;
  return {
    ok: false,
    code: error.code,
    error: error.message,
    fields,
    ...(error.retryAfterSeconds ? { retryAfterSeconds: error.retryAfterSeconds } : {}),
  };
}

export function refused(code: string, error: string): ActionResult<never> {
  return { ok: false, code, error };
}

/** Mock mode has no sign-in server behind it. */
export const MOCK_MODE = refused(
  'MOCK_MODE',
  'The dashboard is on mock data. Set CLENTO_API_URL to use the API.',
);

export const text = (value: unknown) => (typeof value === 'string' ? value : '');
