import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

/** Who and where a request came from, for rate limits, sessions and the audit log. */
export interface RequestMeta {
  /** Equal to the X-Request-Id header. */
  requestId: string;
  /** The client address; behind the load balancer, from X-Forwarded-For (trust proxy 1). */
  ip: string;
  userAgent: string | null;
}

export function requestMetaOf(req: Request): RequestMeta {
  const userAgent = req.headers['user-agent'];
  return {
    requestId: typeof req.id === 'string' ? req.id : '',
    ip: req.ip ?? req.socket.remoteAddress ?? 'unknown',
    userAgent: typeof userAgent === 'string' ? userAgent.slice(0, 300) : null,
  };
}

/** `@Meta() meta: RequestMeta` in a controller method. */
export const Meta = createParamDecorator((_data: unknown, ctx: ExecutionContext) =>
  requestMetaOf(ctx.switchToHttp().getRequest<Request>()),
);
