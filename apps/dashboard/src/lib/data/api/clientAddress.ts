import { isIP } from 'node:net';

/*
 * Every admin call reaches the API from this server, so the API would count the whole office as
 * one address and 50 wrong passwords from anyone would lock everyone out. These headers tell it
 * the person's address, with a secret both share so nobody else can (apps/api
 * src/common/http/client-address.ts).
 */

/**
 * The person's address from X-Forwarded-For. Each proxy adds the address it was called from at
 * the end, so only the last TRUSTED_PROXY_HOPS entries are ours; anything before them is what
 * the browser claimed.
 */
export function clientAddress(forwardedFor: string | null, hops: number): string | null {
  const entries = (forwardedFor ?? '').split(',').map((entry) => entry.trim());
  const address = entries.at(-hops) ?? '';
  return isIP(address) ? address : null;
}

/** Empty without DASHBOARD_PROXY_SECRET, or when the address is not known. */
export function clientAddressHeaders(forwardedFor: string | null): Record<string, string> {
  const secret = process.env.DASHBOARD_PROXY_SECRET?.trim();
  const address = clientAddress(forwardedFor, Number(process.env.TRUSTED_PROXY_HOPS) || 1);
  if (!secret || !address) return {};
  return { 'x-clento-client-address': address, 'x-clento-dashboard-secret': secret };
}
