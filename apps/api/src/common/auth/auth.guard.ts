import {
  type CanActivate,
  type ExecutionContext,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiError } from '../errors/api-error.js';
import type { Caller, Group } from './auth.types.js';
import { Authenticator } from './authenticator.js';
import { ADMIN_RULE, type AdminRule, IS_PUBLIC, type RequestWithCaller } from './decorators.js';

const GROUP_PREFIXES: [string, Group][] = [
  ['/v1/admin/', 'admin'],
  ['/v1/customer/', 'customer'],
  ['/v1/staff/', 'staff'],
];

/** The route group of a request path, or undefined outside the groups. */
export function groupOfPath(path: string): Group | undefined {
  return GROUP_PREFIXES.find(([prefix]) => path.startsWith(prefix))?.[1];
}

export function unauthenticated(): ApiError {
  return new ApiError(
    HttpStatus.UNAUTHORIZED,
    'UNAUTHENTICATED',
    'Sign in to continue.',
    undefined,
    { 'WWW-Authenticate': 'Bearer' },
  );
}

export function forbidden(): ApiError {
  return new ApiError(HttpStatus.FORBIDDEN, 'FORBIDDEN', 'You do not have access to this.');
}

/** The route's pattern (`/v1/admin/team/:id`) for logs, never the filled-in path with ids. */
function routePath(req: RequestWithCaller): string {
  const route = req.route as { path?: unknown } | undefined;
  return typeof route?.path === 'string' ? route.path : req.path;
}

/** Pulls the token from `Authorization: Bearer <token>`. */
export function bearerToken(header: string | undefined): string | undefined {
  if (header === undefined) return undefined;
  const match = /^Bearer ([A-Za-z0-9._~+/-]+=*)$/.exec(header.trim());
  return match?.[1];
}

/**
 * The one global guard (registered by AuthModule with APP_GUARD). Deny by default: a route needs
 * a valid token of its own route group unless it is @Public(), and an admin route also needs a
 * rule (@RequirePermission, @AnyAdmin or @OwnerOrSuperAdmin), checked here.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly authenticator: Authenticator,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return true;
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets) === true) return true;

    const req = context.switchToHttp().getRequest<RequestWithCaller>();
    const group = groupOfPath(req.path);
    if (group === undefined) {
      // A route outside the groups that is not @Public(): a programming mistake. Refuse it.
      this.logger.error(
        { path: routePath(req) },
        'Route outside the route groups is not @Public()',
      );
      throw forbidden();
    }

    const token = bearerToken(req.headers.authorization);
    if (token === undefined) throw unauthenticated();
    const caller = await this.authenticator.authenticate(token, group);

    if (caller.group === 'admin') this.checkAdminRule(caller, targets, req);
    req.caller = caller;
    return true;
  }

  private checkAdminRule(
    caller: Extract<Caller, { group: 'admin' }>,
    targets: Parameters<Reflector['getAllAndOverride']>[1],
    req: RequestWithCaller,
  ): void {
    const rule = this.reflector.getAllAndOverride<AdminRule | undefined>(ADMIN_RULE, targets);
    if (rule === undefined) {
      this.logger.error({ path: routePath(req) }, 'Admin route has no permission rule');
      throw forbidden();
    }
    switch (rule.kind) {
      case 'any-admin':
        return;
      case 'owner-or-super-admin':
        if (caller.role === 'super-admin' || caller.role === 'owner') return;
        throw forbidden();
      case 'permission':
        if (caller.permissions.includes(rule.area)) return;
        throw forbidden();
    }
  }
}
