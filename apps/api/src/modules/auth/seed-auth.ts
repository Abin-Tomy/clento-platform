import type { SeedConfig } from '../../common/config/config.js';
import { hashPassword, passwordProblem } from './crypto/password.js';
import { normalizeIndianMobile } from './crypto/phone.js';
import type { AuthRepo, AuthStore } from './store/auth.repo.js';

export interface SeedOptions {
  /** Clear the Super admin's authenticator and recovery codes, and end their sessions. */
  resetTwoFactor: boolean;
  /** Set the Super admin's password again from SEED_SUPER_ADMIN_PASSWORD. */
  resetPassword: boolean;
  /**
   * Hand the role to someone else: archive the current Super admin, end their sessions and create
   * a new one from SEED_SUPER_ADMIN_*. The new person sets up the authenticator at first sign-in.
   */
  replaceSuperAdmin?: boolean;
  /** Local only: a staff user with this phone, to try the staff sign-in. */
  staffPhone?: string;
}

const SYSTEM = { actorId: null, actorRole: null } as const;

/**
 * The Login and roles part of the seed command (route list, question 11): the one Super admin,
 * created from the environment and set up with the authenticator at their first sign-in. Moving
 * the role to someone else, or resetting their authenticator, is done here too, not by a route.
 * Safe to run again: it changes nothing that is already in place unless asked to, except the
 * Super admin's name, which follows SEED_SUPER_ADMIN_NAME while the email matches. Each run is one
 * transaction: a refused replacement leaves the current Super admin as they were.
 */
export async function seedAuth(
  store: AuthStore,
  seed: SeedConfig,
  options: SeedOptions,
  log: (line: string) => void,
): Promise<void> {
  const problem = passwordProblem(seed.superAdminPassword);
  if (problem) throw new Error(`SEED_SUPER_ADMIN_PASSWORD: ${problem}`);
  if (options.replaceSuperAdmin && (options.resetPassword || options.resetTwoFactor)) {
    throw new Error(
      '--replace-super-admin creates a new Super admin; do not combine it with --reset-password or --reset-two-factor',
    );
  }

  await store.transaction(async (tx) => {
    const admins = await tx.listActiveAdmins();
    const existing = admins.find((u) => u.role === 'superAdmin');
    const now = new Date();

    if (!existing) {
      await createSuperAdmin(tx, seed);
      if (options.replaceSuperAdmin) log('There was no Super admin to replace.');
      log(
        `Created the Super admin ${seed.superAdminEmail}. They set up the authenticator at their first sign-in.`,
      );
    } else if (options.replaceSuperAdmin) {
      if (existing.email === seed.superAdminEmail) {
        throw new Error(
          `${seed.superAdminEmail} is already the Super admin. Put the new person's email in SEED_SUPER_ADMIN_EMAIL, ` +
            'or use --reset-password and --reset-two-factor to give the same person new sign-in details',
        );
      }
      // Archived first: the old account can no longer sign in, refresh or finish a sign-in step.
      await tx.updateUser(existing.id, { archivedAt: now });
      const ended = await tx.revokeUserSessions(existing.id, 'seed-super-admin-replaced', now);
      await audit(tx, 'seed.super_admin_replaced', existing.id, {
        replacedByEmail: seed.superAdminEmail,
      });
      const user = await createSuperAdmin(tx, seed, existing.id);
      log(
        `Archived the Super admin ${existing.email ?? existing.id} and ended ${ended} session(s).`,
      );
      log(
        `Created the Super admin ${seed.superAdminEmail} (${user.id}). They set up the authenticator at their first sign-in.`,
      );
    } else {
      log(`The Super admin is ${existing.email ?? existing.id}; not created again.`);
      if (existing.email === seed.superAdminEmail && existing.name !== seed.superAdminName) {
        // The name follows SEED_SUPER_ADMIN_NAME: the shell and the overview show it.
        await tx.updateUser(existing.id, { name: seed.superAdminName });
        await audit(tx, 'seed.super_admin_renamed', existing.id, {
          from: existing.name,
          to: seed.superAdminName,
        });
        log(`Renamed the Super admin from ${existing.name ?? '(none)'} to ${seed.superAdminName}.`);
      } else if (existing.email !== seed.superAdminEmail) {
        log(
          `SEED_SUPER_ADMIN_EMAIL is ${seed.superAdminEmail}, not the Super admin's email: nothing changed. ` +
            'To hand the role to that person, run again with --replace-super-admin.',
        );
      }
      if (options.resetPassword) {
        await tx.updateCredential(existing.id, {
          passwordHash: await hashPassword(seed.superAdminPassword),
          passwordChangedAt: now,
        });
        await tx.voidResets(existing.id, now);
        await tx.voidChallenges(existing.id, now);
        await tx.revokeUserSessions(existing.id, 'seed-password-reset', now);
        await audit(tx, 'seed.super_admin_password_reset', existing.id);
        log('Reset the Super admin password and ended their sessions.');
      }
      if (options.resetTwoFactor) {
        await tx.updateCredential(existing.id, {
          totpSecretEnc: null,
          totpConfirmedAt: null,
          lastTotpStep: null,
        });
        await tx.deleteRecoveryCodes(existing.id);
        await tx.voidChallenges(existing.id, now);
        await tx.revokeUserSessions(existing.id, 'seed-two-factor-reset', now);
        await audit(tx, 'seed.super_admin_two_factor_reset', existing.id);
        log('Reset the Super admin authenticator; they set it up again at their next sign-in.');
      }
    }

    if (options.staffPhone !== undefined) {
      const phone = normalizeIndianMobile(options.staffPhone);
      if (!phone) throw new Error(`--staff: ${options.staffPhone} is not an Indian mobile number`);
      const city = (await tx.listCities()).find((c) => c.code === 'hyderabad');
      if (!city) throw new Error('The hyderabad city is missing; run the migrations first');
      if (await tx.findUserByPhone('staff', phone)) {
        log(`A staff user with ${phone} already exists.`);
      } else {
        const user = await tx.createUser({
          role: 'staff',
          phone,
          name: 'Test Staff',
          cityId: city.id,
        });
        await audit(tx, 'seed.staff_created', user.id, { phone });
        log(`Created a test staff user with ${phone}.`);
      }
    }
  });
}

/** Creates the Super admin from the seed settings, refusing an email already in use. */
async function createSuperAdmin(tx: AuthRepo, seed: SeedConfig, replaces?: string) {
  if (await tx.findActiveAdminByEmail(seed.superAdminEmail)) {
    throw new Error(
      `${seed.superAdminEmail} already belongs to another team member. Remove them in Settings first, then run this again`,
    );
  }
  if (await tx.findPendingInviteByEmail(seed.superAdminEmail)) {
    throw new Error(
      `${seed.superAdminEmail} has a pending invite. Cancel it in Settings first, then run this again`,
    );
  }
  const user = await tx.createUser({
    role: 'superAdmin',
    email: seed.superAdminEmail,
    name: seed.superAdminName,
    allCities: true,
  });
  await tx.createCredential(user.id, await hashPassword(seed.superAdminPassword));
  await audit(tx, 'seed.super_admin_created', user.id, {
    email: seed.superAdminEmail,
    ...(replaces === undefined ? {} : { replaces }),
  });
  return user;
}

function audit(tx: AuthRepo, action: string, entityId: string, changes?: Record<string, unknown>) {
  return tx.insertAudit({
    ...SYSTEM,
    action,
    entityType: 'user',
    entityId,
    changes: changes as never,
  });
}
