import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import type { NextFunction, Request, Response } from 'express';

/*
 * The person's address behind the dashboard (docs/routes/login-and-roles.md, question 13). The
 * dashboard's server makes every admin call, so without this the whole office would share its
 * address, and with it one sign-in limit. The dashboard sends the address it saw together with
 * DASHBOARD_PROXY_SECRET; without the right secret the address is ignored, so nobody else can
 * choose theirs. The mobile apps call the API directly and send neither header.
 */

export const CLIENT_ADDRESS_HEADER = 'x-clento-client-address';
export const DASHBOARD_SECRET_HEADER = 'x-clento-dashboard-secret';

declare module 'express-serve-static-core' {
  interface Request {
    /** Set only when the dashboard vouched for it. Read it through requestMetaOf(). */
    clientAddress?: string;
  }
}

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Runs before the request logger, and removes both headers so the secret is never logged. */
export function clientAddressMiddleware(secret: string | null) {
  const expected = secret === null ? null : digest(secret);
  return (req: Request, _res: Response, next: NextFunction): void => {
    const given = req.headers[DASHBOARD_SECRET_HEADER];
    const address = req.headers[CLIENT_ADDRESS_HEADER];
    delete req.headers[DASHBOARD_SECRET_HEADER];
    delete req.headers[CLIENT_ADDRESS_HEADER];
    if (
      expected !== null &&
      typeof given === 'string' &&
      typeof address === 'string' &&
      isIP(address) !== 0 &&
      timingSafeEqual(digest(given), expected)
    ) {
      req.clientAddress = address;
    }
    next();
  };
}
