import { Inject, Injectable } from '@nestjs/common';
import { jwtVerify, SignJWT } from 'jose';
import { GROUPS, type Group, ROLES, type Role } from '../../common/auth/auth.types.js';
import { APP_CONFIG } from '../../common/config/config.module.js';
import type { AppConfig } from '../../common/config/config.js';

/*
 * Access tokens (docs/routes/login-and-roles.md, Tokens and sessions): a JWT signed with HS256,
 * valid ACCESS_TOKEN_TTL_SECONDS (15 minutes), holding exactly `sub`, `role`, `group`, `sid`,
 * `iat` and `exp`. Company, permissions and city access are looked up per request instead, so
 * a change applies at once. Only HS256 is accepted on the way in (no `none`, no key confusion).
 */

export interface AccessClaims {
  sub: string;
  role: Role;
  group: Group;
  sid: string;
}

const ALGORITHM = 'HS256';
/** Seconds of clock difference allowed between API tasks. */
const CLOCK_TOLERANCE = 5;

@Injectable()
export class TokenService {
  private readonly key: Uint8Array;
  private readonly ttlSeconds: number;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.key = new TextEncoder().encode(config.auth.jwtSecret);
    this.ttlSeconds = config.auth.accessTokenTtlSeconds;
  }

  async sign(claims: AccessClaims, now: Date): Promise<{ token: string; expiresAt: Date }> {
    const iat = Math.floor(now.getTime() / 1000);
    const exp = iat + this.ttlSeconds;
    const token = await new SignJWT({ role: claims.role, group: claims.group, sid: claims.sid })
      .setProtectedHeader({ alg: ALGORITHM, typ: 'JWT' })
      .setSubject(claims.sub)
      .setIssuedAt(iat)
      .setExpirationTime(exp)
      .sign(this.key);
    return { token, expiresAt: new Date(exp * 1000) };
  }

  /** The claims of a valid token, or undefined for anything else (bad, expired, altered). */
  async verify(token: string, now: Date): Promise<AccessClaims | undefined> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        algorithms: [ALGORITHM],
        currentDate: now,
        clockTolerance: CLOCK_TOLERANCE,
        requiredClaims: ['sub', 'iat', 'exp'],
      });
      const { sub, role, group, sid } = payload;
      if (
        typeof sub !== 'string' ||
        typeof sid !== 'string' ||
        !(ROLES as readonly unknown[]).includes(role) ||
        !(GROUPS as readonly unknown[]).includes(group)
      ) {
        return undefined;
      }
      return { sub, sid, role: role as Role, group: group as Group };
    } catch {
      return undefined;
    }
  }
}
