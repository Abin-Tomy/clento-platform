import { Injectable } from '@nestjs/common';
import type { Caller } from '../../common/auth/auth.types.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { toDbRole } from './roles.js';
import { PrismaAuthRepo } from './store/prisma-auth.repo.js';
import { type AuthRepo, AuthStore } from './store/auth.repo.js';

/** `{ role: ['store', 'operations'] }`: each changed field, before and after. */
export type AuditChanges = Record<string, [unknown, unknown]> | Record<string, unknown>;

export interface AuditEntry {
  /** Null for the seed command and other system actions. */
  actor: Pick<Caller, 'id' | 'role'> | null;
  /** `<area>.<what happened>`, for example `team.role_changed`, `orders.cancelled`. */
  action: string;
  entityType: string;
  entityId: string | null;
  changes?: AuditChanges;
  requestId?: string | null;
}

/**
 * The audit log of admin actions, for every module (ARCHITECTURE, Security). Entries are final:
 * the database refuses to change or delete them.
 *
 * Other modules call `record(entry, tx)` with their own Prisma transaction, so the entry and the
 * change are saved together or not at all.
 */
@Injectable()
export class AuditService {
  constructor(private readonly store: AuthStore) {}

  /** For other modules: inside their Prisma transaction. */
  record(entry: AuditEntry, tx: Prisma.TransactionClient): Promise<void> {
    return this.write(entry, new PrismaAuthRepo(tx));
  }

  /** For this module: on its own repo or transaction. */
  write(entry: AuditEntry, repo: AuthRepo = this.store.repo): Promise<void> {
    return repo.insertAudit({
      actorId: entry.actor?.id ?? null,
      actorRole: entry.actor ? toDbRole(entry.actor.role) : null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      changes: entry.changes as Prisma.InputJsonValue | undefined,
      requestId: entry.requestId ?? null,
    });
  }
}
