import { HttpStatus, Injectable } from '@nestjs/common';
import type { AdminCaller, Caller, Role } from '../../common/auth/auth.types.js';
import { ApiError } from '../../common/errors/api-error.js';
import { normalizeIndianMobile } from './crypto/phone.js';
import { toApiRole } from './roles.js';
import { SessionService } from './session.service.js';
import { AuthStore, UniqueViolation } from './store/auth.repo.js';

/** The cities a query must be limited to: every city, or these. */
export type CityScope = { all: true } | { all: false; cityIds: string[] };

/**
 * What other modules may use from Login and roles (docs/routes/login-and-roles.md, What other
 * modules get). They never read its tables; they call these, use the guards and decorators in
 * src/common/auth, and AuditService for the audit log.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly store: AuthStore,
    private readonly sessions: SessionService,
  ) {}

  /** For the Staff module (phase 3A): a staff user who can sign in with this phone. */
  async createStaffUser(phone: string, name: string, cityId: string): Promise<{ id: string }> {
    const e164 = normalizeIndianMobile(phone);
    if (e164 === undefined) {
      throw new ApiError(
        HttpStatus.BAD_REQUEST,
        'VALIDATION_FAILED',
        'Some fields are missing or not valid.',
        [{ field: 'phone', message: 'Enter a 10-digit Indian mobile number.' }],
      );
    }
    try {
      const user = await this.store.repo.createUser({ role: 'staff', phone: e164, name, cityId });
      return { id: user.id };
    } catch (err) {
      if (err instanceof UniqueViolation) {
        throw new ApiError(
          HttpStatus.CONFLICT,
          'PHONE_TAKEN',
          'A staff member already has this phone number.',
        );
      }
      throw err;
    }
  }

  /** Disables a user and ends their sessions; their next request fails. */
  async disableUser(id: string): Promise<void> {
    await this.store.transaction(async (tx) => {
      await tx.updateUser(id, { status: 'disabled' });
      await this.sessions.revokeAll(id, 'disabled', tx);
    });
  }

  /** The cities a caller's queries are limited to. Customers and staff follow their own records. */
  cityScope(caller: Caller): CityScope {
    if (caller.group !== 'admin') return { all: true };
    const admin: AdminCaller = caller;
    return admin.allCities ? { all: true } : { all: false, cityIds: admin.cityIds };
  }

  /** A name and role for showing who did something, or null. */
  async getUserSummary(
    id: string,
  ): Promise<{ id: string; name: string | null; role: Role } | null> {
    const user = await this.store.repo.findUser(id);
    return user ? { id: user.id, name: user.name, role: toApiRole(user.role) } : null;
  }
}
