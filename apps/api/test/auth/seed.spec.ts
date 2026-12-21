import { describe, expect, it } from 'vitest';
import { verifyPassword } from '../../src/modules/auth/crypto/password.js';
import { seedAuth } from '../../src/modules/auth/seed-auth.js';
import { FakeClock } from '../fakes/fake-clock.js';
import { MemoryAuthStore } from '../fakes/memory-auth.repo.js';

const seed = {
  superAdminEmail: 'admin@clento.local',
  superAdminName: 'Super Admin',
  superAdminPassword: 'local-only-password-change-me',
};
const none = { resetTwoFactor: false, resetPassword: false };

describe('seed command (Login and roles)', () => {
  it('creates the one Super admin once, without an authenticator', async () => {
    const store = new MemoryAuthStore(new FakeClock());
    const lines: string[] = [];
    await seedAuth(store, seed, none, (l) => lines.push(l));
    await seedAuth(store, seed, none, (l) => lines.push(l));
    const supers = store.repo.t.users.filter((u) => u.role === 'superAdmin');
    expect(supers).toHaveLength(1);
    expect(supers[0]).toMatchObject({ email: 'admin@clento.local', allCities: true });
    const credential = store.repo.t.credentials[0]!;
    expect(credential.totpConfirmedAt).toBeNull();
    expect(await verifyPassword(credential.passwordHash, seed.superAdminPassword)).toBe(true);
    expect(lines[1]).toMatch(/not created again/);
    expect(store.repo.t.audit.map((e) => e.action)).toEqual(['seed.super_admin_created']);
  });

  it('resets the Super admin authenticator and password only when asked, ending sessions', async () => {
    const clock = new FakeClock();
    const store = new MemoryAuthStore(clock);
    await seedAuth(store, seed, none, () => {});
    const id = store.repo.t.users[0]!.id;
    await store.repo.updateCredential(id, { totpSecretEnc: 'v1.x', totpConfirmedAt: clock.now() });
    await store.repo.createSession({
      userId: id,
      group: 'admin',
      refreshHash: 'h',
      remember: false,
      expiresAt: new Date(Date.now() + 1e9),
    });

    await seedAuth(
      store,
      { ...seed, superAdminPassword: 'a different long password' },
      { resetTwoFactor: true, resetPassword: true },
      () => {},
    );
    const credential = store.repo.t.credentials[0]!;
    expect(credential.totpSecretEnc).toBeNull();
    expect(await verifyPassword(credential.passwordHash, 'a different long password')).toBe(true);
    expect(store.repo.t.sessions.every((s) => s.revokedAt !== null)).toBe(true);
  });

  it('replaces the Super admin: archives the old one, ends their sessions, creates the new one', async () => {
    const clock = new FakeClock();
    const store = new MemoryAuthStore(clock);
    await seedAuth(store, seed, none, () => {});
    const oldId = store.repo.t.users[0]!.id;
    await store.repo.createSession({
      userId: oldId,
      group: 'admin',
      refreshHash: 'h',
      remember: false,
      expiresAt: new Date(Date.now() + 1e9),
    });

    const lines: string[] = [];
    const next = {
      ...seed,
      superAdminEmail: 'new.owner@clento.local',
      superAdminName: 'New Admin',
    };
    await seedAuth(store, next, { ...none, replaceSuperAdmin: true }, (l) => lines.push(l));

    const old = store.repo.t.users.find((u) => u.id === oldId)!;
    expect(old.archivedAt).not.toBeNull();
    expect(store.repo.t.sessions.every((s) => s.revokedAt !== null)).toBe(true);
    const active = (await store.repo.listActiveAdmins()).filter((u) => u.role === 'superAdmin');
    expect(active).toHaveLength(1);
    expect(active[0]).toMatchObject({ email: 'new.owner@clento.local', name: 'New Admin' });
    const credential = store.repo.t.credentials.find((c) => c.userId === active[0]!.id)!;
    expect(credential.totpConfirmedAt).toBeNull();
    expect(await verifyPassword(credential.passwordHash, seed.superAdminPassword)).toBe(true);
    expect(store.repo.t.audit.map((e) => e.action)).toEqual([
      'seed.super_admin_created',
      'seed.super_admin_replaced',
      'seed.super_admin_created',
    ]);
    expect(lines.join('\n')).toMatch(
      /Archived the Super admin admin@clento\.local and ended 1 session/,
    );

    // Running it again with the same settings changes nothing more.
    await expect(
      seedAuth(store, next, { ...none, replaceSuperAdmin: true }, () => {}),
    ).rejects.toThrow(/already the Super admin/);
    await seedAuth(store, next, none, () => {});
    expect(store.repo.t.users.filter((u) => u.role === 'superAdmin')).toHaveLength(2);
  });

  it('refuses a replacement whose email is taken, leaving the current Super admin in place', async () => {
    const clock = new FakeClock();
    const store = new MemoryAuthStore(clock);
    await seedAuth(store, seed, none, () => {});
    const superId = store.repo.t.users[0]!.id;
    await store.repo.createUser({ role: 'owner', email: 'owner@clento.local', name: 'Owner' });
    await store.repo.createInvite({
      email: 'invited@clento.local',
      role: 'finance',
      allCities: true,
      cityIds: [],
      tokenHash: 'invite-hash',
      invitedById: superId,
      expiresAt: new Date(Date.now() + 1e9),
    });
    const replace = { ...none, replaceSuperAdmin: true };

    await expect(
      seedAuth(store, { ...seed, superAdminEmail: 'owner@clento.local' }, replace, () => {}),
    ).rejects.toThrow(/already belongs to another team member/);
    await expect(
      seedAuth(store, { ...seed, superAdminEmail: 'invited@clento.local' }, replace, () => {}),
    ).rejects.toThrow(/pending invite/);
    await expect(
      seedAuth(
        store,
        { ...seed, superAdminEmail: 'x@clento.local' },
        { ...replace, resetPassword: true },
        () => {},
      ),
    ).rejects.toThrow(/do not combine/);

    expect(store.repo.t.users.find((u) => u.id === superId)!.archivedAt).toBeNull();
    expect(store.repo.t.users.filter((u) => u.role === 'superAdmin')).toHaveLength(1);
    expect(store.repo.t.audit.map((e) => e.action)).toEqual(['seed.super_admin_created']);
  });

  it('renames the Super admin to follow SEED_SUPER_ADMIN_NAME, only for the same email', async () => {
    const store = new MemoryAuthStore(new FakeClock());
    await seedAuth(store, seed, none, () => {});
    const lines: string[] = [];
    await seedAuth(store, { ...seed, superAdminName: 'Nehal Noby' }, none, (l) => lines.push(l));
    expect(store.repo.t.users[0]).toMatchObject({ name: 'Nehal Noby' });
    expect(lines.join('\n')).toMatch(/Renamed the Super admin from Super Admin to Nehal Noby/);
    expect(store.repo.t.audit.at(-1)).toMatchObject({
      action: 'seed.super_admin_renamed',
      changes: { from: 'Super Admin', to: 'Nehal Noby' },
    });

    // Same name again: nothing to record.
    await seedAuth(store, { ...seed, superAdminName: 'Nehal Noby' }, none, () => {});
    expect(store.repo.t.audit.filter((e) => e.action === 'seed.super_admin_renamed')).toHaveLength(
      1,
    );

    // Another email: the Super admin is left alone.
    const other: string[] = [];
    await seedAuth(
      store,
      { ...seed, superAdminEmail: 'someone@clento.local', superAdminName: 'Someone' },
      none,
      (l) => other.push(l),
    );
    expect(store.repo.t.users[0]).toMatchObject({ name: 'Nehal Noby' });
    expect(other.join('\n')).toMatch(/--replace-super-admin/);
  });

  it('refuses a weak password and adds a local test staff user', async () => {
    const store = new MemoryAuthStore(new FakeClock());
    await expect(
      seedAuth(store, { ...seed, superAdminPassword: 'short' }, none, () => {}),
    ).rejects.toThrow(/12 characters/);
    await seedAuth(store, seed, { ...none, staffPhone: '9000012345' }, () => {});
    expect(await store.repo.findUserByPhone('staff', '+919000012345')).toMatchObject({
      name: 'Test Staff',
    });
  });
});
