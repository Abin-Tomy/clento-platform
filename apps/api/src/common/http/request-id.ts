import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export const REQUEST_ID_HEADER = 'X-Request-Id';

/**
 * An incoming id is kept only if it is short and plain, so a caller cannot put line breaks or
 * markup into our logs. Anything else is replaced with a new UUID.
 */
const ACCEPTED_ID = /^[A-Za-z0-9._-]{8,128}$/;

export function pickRequestId(incoming: string | string[] | undefined): string {
  return typeof incoming === 'string' && ACCEPTED_ID.test(incoming) ? incoming : randomUUID();
}

/** Gives the request an id (the caller's, if acceptable) and returns it in X-Request-Id. */
export function ensureRequestId(req: Request, res: Response): string {
  // `req.id` is declared by pino-http, which reads it to tag the request's log lines.
  const current: unknown = req.id;
  const id =
    typeof current === 'string' && current !== ''
      ? current
      : pickRequestId(req.headers['x-request-id']);
  req.id = id;
  if (!res.headersSent) res.setHeader(REQUEST_ID_HEADER, id);
  return id;
}

/**
 * Registered first in configureApp, before the body parser, so even a request with malformed
 * JSON has an id in its error response and its log lines (docs/decisions/0004, rule 11).
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  ensureRequestId(req, res);
  next();
}
