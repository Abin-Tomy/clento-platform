import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { applyDecorators } from '@nestjs/common';
import type { Request } from 'express';
import type { Caller, PermissionArea } from './auth.types.js';

/*
 * Every route is closed unless it says otherwise (AuthGuard, deny by default):
 *
 *   @Public()                       no token: sign-in routes and the health checks
 *   customer and staff routes       a token of that group is enough
 *   @RequirePermission('orders')    admin route: the caller's role must have the area
 *   @AnyAdmin()                     admin route every signed-in admin may use (/v1/admin/me)
 *   @OwnerOrSuperAdmin()            admin route for the Super admin and Owners (audit log)
 *
 * An admin route with none of the last three is refused for everyone, and a test lists it.
 */

export const IS_PUBLIC = 'auth:public';
export const ADMIN_RULE = 'auth:admin-rule';

export type AdminRule =
  | { kind: 'permission'; area: PermissionArea }
  | { kind: 'any-admin' }
  | { kind: 'owner-or-super-admin' };

/** No token needed. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Admin route: the caller's role must have this area on (the Super admin has every area). */
export const RequirePermission = (area: PermissionArea) =>
  applyDecorators(
    SetMetadata(ADMIN_RULE, { kind: 'permission', area } satisfies AdminRule),
    ApiBearerAuth(),
  );

/** Admin route every signed-in admin may use. */
export const AnyAdmin = () =>
  applyDecorators(
    SetMetadata(ADMIN_RULE, { kind: 'any-admin' } satisfies AdminRule),
    ApiBearerAuth(),
  );

/** Admin route for the Super admin and Owners only. */
export const OwnerOrSuperAdmin = () =>
  applyDecorators(
    SetMetadata(ADMIN_RULE, { kind: 'owner-or-super-admin' } satisfies AdminRule),
    ApiBearerAuth(),
  );

/** Customer or staff route that needs a token (marks it in the OpenAPI file). */
export const SignedIn = () => ApiBearerAuth();

export interface RequestWithCaller extends Request {
  caller?: Caller;
}

/** The signed-in caller, set by AuthGuard. Only on routes that are not @Public(). */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const caller = ctx.switchToHttp().getRequest<RequestWithCaller>().caller;
  if (caller === undefined) throw new Error('@CurrentUser() used on a route without a caller');
  return caller;
});
