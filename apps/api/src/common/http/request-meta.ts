import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

/** Who and where a request came from, for rate limits, sessions and the audit log. */
export interface RequestMeta {
  /** Equal to the X-Request-Id header. */
  requestId: string;
  /**
   * The person's address: what the dashboard vouched for (client-address.ts), otherwise the
   * caller's, from X-Forwarded-For behind TRUSTED_PROXY_HOPS proxies.
   */
  ip: string;
  userAgent: string | null;
}

export function requestMetaOf(req: Request): RequestMeta {
  const userAgent = req.headers['user-agent'];
  return {
    requestId: typeof req.id === 'string' ? req.id : '',
    ip: req.clientAddress ?? req.ip ?? req.socket.remoteAddress ?? 'unknown',
    userAgent: typeof userAgent === 'string' ? userAgent.slice(0, 300) : null,
  };
}

/** `@Meta() meta: RequestMeta` in a controller method. */
export const Meta = createParamDecorator((_data: unknown, ctx: ExecutionContext) =>
  requestMetaOf(ctx.switchToHttp().getRequest<Request>()),
);
