import { createApiClient, type ApiClient } from '@clento/api-client';
import type { TokenPair } from './session';

/*
 * Refreshing the session, for src/proxy.ts. Each refresh retires the old refresh token, and the
 * API revokes the whole session when a retired one is used again (route list, Tokens and
 * sessions). A page load fires several requests at once (the page, prefetches, server actions),
 * and once the access cookie has expired each would refresh with the same token, so the second
 * would end the session. Refreshes for one token therefore share one call, and its answer is
 * kept a short while for requests that still carry the old cookie.
 *
 * This holds within one dashboard server process. Running several behind a load balancer needs
 * sticky sessions or a shared store here.
 */

export type RefreshResult =
  | { ok: true; tokens: TokenPair }
  /** invalid: the API refused the token (sign in again). Otherwise it could not be reached. */
  | { ok: false; invalid: boolean };

const KEEP_MS = 30_000;
const inFlight = new Map<string, { result: Promise<RefreshResult>; at: number }>();
let client: { baseUrl: string; api: ApiClient } | null = null;

function api(baseUrl: string): ApiClient {
  if (client?.baseUrl !== baseUrl) client = { baseUrl, api: createApiClient({ baseUrl }) };
  return client.api;
}

async function callRefresh(baseUrl: string, refreshToken: string): Promise<RefreshResult> {
  try {
    const { data, response } = await api(baseUrl).POST('/v1/admin/auth/refresh', {
      body: { refreshToken },
      cache: 'no-store',
    });
    if (data) return { ok: true, tokens: data };
    return { ok: false, invalid: response.status === 401 || response.status === 400 };
  } catch {
    return { ok: false, invalid: false };
  }
}

export function refreshSession(
  baseUrl: string,
  refreshToken: string,
  now = Date.now(),
): Promise<RefreshResult> {
  for (const [token, entry] of inFlight) {
    if (now - entry.at > KEEP_MS) inFlight.delete(token);
  }
  const existing = inFlight.get(refreshToken);
  if (existing) return existing.result;
  const result = callRefresh(baseUrl, refreshToken);
  inFlight.set(refreshToken, { result, at: now });
  // A failed call that never reached the API may be retried by the next request.
  void result.then((r) => {
    if (!r.ok && !r.invalid) inFlight.delete(refreshToken);
  });
  return result;
}
