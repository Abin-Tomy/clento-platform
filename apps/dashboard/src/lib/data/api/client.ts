import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createApiClient, type ApiClient, type ApiErrorBody } from '@clento/api-client';
import { ACCESS_COOKIE, SESSION_COOKIE_NAMES, apiBaseUrl } from './session';

/*
 * The API, called from the dashboard server (src/lib/data only). Pages and components never
 * import this or any @clento/api-client type: src/lib/data maps API shapes to src/types.
 */

/** An error the API answered with (decision 0004's shape), or one reaching it. */
export class ApiFailure extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: { field: string; message: string }[] = [],
    readonly requestId?: string,
    /** From Retry-After on a 429 (SIGN_IN_LOCKED and the other rate limits). */
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = 'ApiFailure';
  }
}

const UNREACHABLE = new ApiFailure(
  503,
  'API_UNREACHABLE',
  'The server could not be reached. Try again in a moment.',
);

let client: { baseUrl: string; api: ApiClient } | null = null;

/** The typed client. Only call it when apiBaseUrl() is set (the API mode). */
export function api(): ApiClient {
  const baseUrl = apiBaseUrl();
  if (!baseUrl) throw new Error('CLENTO_API_URL is not set: the dashboard is in mock mode');
  if (client?.baseUrl !== baseUrl) client = { baseUrl, api: createApiClient({ baseUrl }) };
  return client.api;
}

/** Headers for an admin route: the signed-in admin's bearer token, and never a cached answer. */
export async function authed(): Promise<{ headers: Record<string, string>; cache: 'no-store' }> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  return { headers: token ? { Authorization: `Bearer ${token}` } : {}, cache: 'no-store' };
}

/** For the sign-in routes, which take no token. */
export const anonymous = { cache: 'no-store' } as const;

function failureOf(response: Response, body: unknown): ApiFailure {
  const { status } = response;
  const error = (body as Partial<ApiErrorBody> | undefined)?.error;
  const retryAfter = Number(response.headers.get('retry-after'));
  if (error?.code) {
    return new ApiFailure(
      status,
      error.code,
      error.message,
      error.fields ?? [],
      error.requestId,
      Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
    );
  }
  return new ApiFailure(status, 'UNKNOWN', 'Something went wrong. Please try again.');
}

/**
 * The session has ended (revoked, archived, signed out elsewhere): forget the cookies and open
 * the login page. Cookies can only be changed in a server action or route handler, so while
 * rendering a page this goes through /session-ended, which clears them.
 */
async function endSession(): Promise<never> {
  let cleared = false;
  try {
    const jar = await cookies();
    for (const name of SESSION_COOKIE_NAMES) jar.delete(name);
    cleared = true;
  } catch {
    // Rendering a page: cookies are read-only here.
  }
  redirect(cleared ? '/login?reason=expired' : '/session-ended');
}

interface Answer<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/**
 * Waits for an openapi-fetch call and returns its data, or throws ApiFailure. An
 * UNAUTHENTICATED answer on an admin route ends the session (see endSession); the sign-in routes
 * pass signIn so their own 401 codes reach the form instead.
 */
export async function call<T>(
  request: Promise<Answer<T>>,
  options: { signIn?: boolean } = {},
): Promise<T> {
  let answer: Answer<T>;
  try {
    answer = await request;
  } catch {
    throw UNREACHABLE;
  }
  const { data, error, response } = answer;
  if (response.ok) return data as T;
  const failure = failureOf(response, error);
  if (!options.signIn && failure.code === 'UNAUTHENTICATED') return endSession();
  throw failure;
}
