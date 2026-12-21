import type { Caller, Group } from './auth.types.js';

/**
 * Turns a bearer token into the caller, or throws ApiError UNAUTHENTICATED. Provided by the
 * Login and roles module (src/modules/auth); AuthGuard depends only on this, so src/common never
 * imports a module.
 *
 * It checks the token's signature, expiry and group, that the session is not revoked or expired,
 * and that the user is active and not archived. For admins it also loads the role's permissions
 * and city access, which are read per request so a change applies at once.
 */
export abstract class Authenticator {
  abstract authenticate(token: string, group: Group): Promise<Caller>;
}
