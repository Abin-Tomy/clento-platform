import { Injectable } from '@nestjs/common';
import { forbidden, unauthenticated } from '../../common/auth/auth.guard.js';
import { type Caller, type Group, groupOfRole, isAdminRole } from '../../common/auth/auth.types.js';
import { Authenticator } from '../../common/auth/authenticator.js';
import { Clock } from './clock.js';
import { PermissionsService } from './permissions.service.js';
import { toApiRole } from './roles.js';
import { AuthStore } from './store/auth.repo.js';
import { TokenService } from './token.service.js';

/**
 * AuthGuard's view of this module. On every request: the token's signature and expiry, its
 * group against the route's, the session (not revoked, not expired, this user's) and the user
 * (active, not archived). The role comes from the database, not the token, so a role change
 * applies on the next request.
 */
@Injectable()
export class AuthAuthenticator extends Authenticator {
  constructor(
    private readonly tokens: TokenService,
    private readonly store: AuthStore,
    private readonly permissions: PermissionsService,
    private readonly clock: Clock,
  ) {
    super();
  }

  async authenticate(token: string, group: Group): Promise<Caller> {
    const claims = await this.tokens.verify(token, this.clock.now());
    if (claims === undefined) throw unauthenticated();
    // A valid token from another app: signed in, but this group does not answer it.
    if (claims.group !== group) throw forbidden();

    const session = await this.store.repo.findSessionWithUser(claims.sid);
    const now = this.clock.now();
    if (
      session === null ||
      session.userId !== claims.sub ||
      session.group !== group ||
      session.revokedAt !== null ||
      session.expiresAt <= now
    ) {
      throw unauthenticated();
    }
    const { user } = session;
    if (user.status !== 'active' || user.archivedAt !== null) throw unauthenticated();

    const role = toApiRole(user.role);
    if (groupOfRole(role) !== group) throw unauthenticated();

    const base = { id: user.id, sessionId: session.id };
    if (role === 'customer') return { ...base, role, group: 'customer' };
    if (role === 'staff') return { ...base, role, group: 'staff' };
    if (!isAdminRole(role)) throw unauthenticated();

    const [permissions, access] = await Promise.all([
      this.permissions.permissionsFor(role),
      this.permissions.cityAccess(user.id, user.allCities || role === 'super-admin'),
    ]);
    return { ...base, role, group: 'admin', permissions, ...access };
  }
}
