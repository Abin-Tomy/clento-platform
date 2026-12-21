import { Injectable } from '@nestjs/common';
import { istDayRange } from '@clento/shared';
import {
  type AdminCaller,
  ASSIGNABLE_ROLES,
  PERMISSION_AREAS,
} from '../../common/auth/auth.types.js';
import type { RequestMeta } from '../../common/http/request-meta.js';
import { AuditService } from './audit.service.js';
import { AuthErrors } from './auth.errors.js';
import { PermissionsService, type PermissionMatrix } from './permissions.service.js';
import { toApiRole, toDbRole } from './roles.js';
import { AuthStore, type City, type CityStatus, UniqueViolation } from './store/auth.repo.js';

export interface CityView {
  id: string;
  code: string;
  name: string;
  status: CityStatus;
}

export interface AuditQuery {
  actorId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  /** IST calendar days, inclusive. */
  from?: string;
  to?: string;
}

const cityView = (city: City): CityView => ({
  id: city.id,
  code: city.code,
  name: city.name,
  status: city.status,
});

/**
 * The rest of Settings: the permissions matrix, the cities, and reading the audit log
 * (docs/routes/login-and-roles.md, Role permissions, Cities, Audit log).
 */
@Injectable()
export class SettingsService {
  constructor(
    private readonly store: AuthStore,
    private readonly permissions: PermissionsService,
    private readonly audit: AuditService,
  ) {}

  // Role permissions

  matrix(): Promise<PermissionMatrix> {
    return this.permissions.matrix();
  }

  /** Saves the whole matrix. owner.settings must stay on. One audit entry lists the changed cells. */
  async saveMatrix(
    actor: AdminCaller,
    next: PermissionMatrix,
    meta: RequestMeta,
  ): Promise<PermissionMatrix> {
    if (!next.owner.settings) throw AuthErrors.permissionLocked();
    const saved = await this.store.transaction(async (tx) => {
      const before = await this.permissions.matrixFrom(tx);
      const changes: Record<string, [boolean, boolean]> = {};
      for (const role of ASSIGNABLE_ROLES) {
        for (const area of PERMISSION_AREAS) {
          if (before[role][area] !== next[role][area]) {
            changes[`${role}.${area}`] = [before[role][area], next[role][area]];
          }
        }
      }
      if (Object.keys(changes).length > 0) {
        await tx.setRolePermissions(
          ASSIGNABLE_ROLES.flatMap((role) =>
            PERMISSION_AREAS.map((area) => ({
              role: toDbRole(role),
              area,
              allowed: next[role][area],
            })),
          ),
        );
        await this.audit.write(
          {
            actor,
            action: 'roles.permissions_changed',
            entityType: 'role_permissions',
            entityId: null,
            changes,
            requestId: meta.requestId,
          },
          tx,
        );
      }
      return this.permissions.matrixFrom(tx);
    });
    await this.permissions.forgetMatrix();
    return saved;
  }

  // Cities

  async cities(liveOnly = false): Promise<CityView[]> {
    const all = await this.store.repo.listCities();
    return all.filter((c) => !liveOnly || c.status === 'live').map(cityView);
  }

  async createCity(
    actor: AdminCaller,
    input: { code: string; name: string; status: CityStatus },
    meta: RequestMeta,
  ): Promise<CityView> {
    const city = await this.store.transaction(async (tx) => {
      let created: City;
      try {
        created = await tx.createCity({
          code: input.code,
          name: input.name.trim(),
          status: input.status,
        });
      } catch (err) {
        if (err instanceof UniqueViolation) throw AuthErrors.cityCodeTaken();
        throw err;
      }
      await this.audit.write(
        {
          actor,
          action: 'cities.created',
          entityType: 'city',
          entityId: created.id,
          changes: { code: created.code, name: created.name, status: created.status },
          requestId: meta.requestId,
        },
        tx,
      );
      return created;
    });
    return cityView(city);
  }

  async updateCity(
    actor: AdminCaller,
    id: string,
    input: { name?: string; status?: CityStatus },
    meta: RequestMeta,
  ): Promise<CityView> {
    const city = await this.store.transaction(async (tx) => {
      const before = await tx.findCity(id);
      if (!before) throw AuthErrors.notFound('This city');
      if (before.status === 'live' && input.status === 'planned') {
        const live = await tx.lockLiveCityIds();
        if (live.filter((cityId) => cityId !== id).length === 0) throw AuthErrors.lastLiveCity();
      }
      const after = await tx.updateCity(id, {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      });
      const changes: Record<string, [string, string]> = {};
      if (before.name !== after.name) changes.name = [before.name, after.name];
      if (before.status !== after.status) changes.status = [before.status, after.status];
      if (Object.keys(changes).length > 0) {
        await this.audit.write(
          {
            actor,
            action: 'cities.changed',
            entityType: 'city',
            entityId: id,
            changes,
            requestId: meta.requestId,
          },
          tx,
        );
      }
      return after;
    });
    return cityView(city);
  }

  // Audit log

  async auditLog(query: AuditQuery, page: number, pageSize: number) {
    const { items, total } = await this.store.repo.listAudit(
      {
        actorId: query.actorId,
        action: query.action,
        entityType: query.entityType,
        entityId: query.entityId,
        from: query.from ? istDayRange(query.from).start : undefined,
        to: query.to ? istDayRange(query.to).end : undefined,
      },
      (page - 1) * pageSize,
      pageSize,
    );
    const actorIds = [
      ...new Set(items.map((i) => i.actorId).filter((id): id is string => id !== null)),
    ];
    const actors = new Map<string, { name: string | null }>();
    for (const id of actorIds) {
      const user = await this.store.repo.findUser(id);
      if (user) actors.set(id, { name: user.name });
    }
    return {
      total,
      items: items.map((entry) => ({
        id: entry.id,
        at: entry.at,
        actor:
          entry.actorId === null
            ? null
            : {
                id: entry.actorId,
                name: actors.get(entry.actorId)?.name ?? null,
                role: entry.actorRole ? toApiRole(entry.actorRole) : null,
              },
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        changes: entry.changes,
        requestId: entry.requestId,
      })),
    };
  }
}
