import { Injectable, Logger } from '@nestjs/common';
import {
  type AdminRole,
  ASSIGNABLE_ROLES,
  type AssignableRole,
  PERMISSION_AREAS,
  type PermissionArea,
} from '../../common/auth/auth.types.js';
import { toApiRole } from './roles.js';
import { AuthCache, CacheUnavailable } from './store/auth-cache.js';
import { type AuthRepo, AuthStore } from './store/auth.repo.js';

export type PermissionMatrix = Record<AssignableRole, Record<PermissionArea, boolean>>;

export interface CityAccess {
  allCities: boolean;
  cityIds: string[];
}

const MATRIX_KEY = 'auth:permissions:v1';
const accessKey = (userId: string) => `auth:city-access:v1:${userId}`;
/** Cached entries are also cleared on every change; the expiry is a backstop. */
const TTL_SECONDS = 300;
/**
 * After a change the entry is not just deleted: a request that read the old value before the
 * change was saved could still write it back, and it would stay for TTL_SECONDS. The key holds
 * null this long instead. Null counts as "not cached", and requests only fill an absent key.
 */
const HOLD_SECONDS = 10;

/**
 * Role permissions and city access, read on every admin request (so a change applies at once:
 * route list, question 4). Cached in the cache Redis and cleared when they change; while Redis is
 * down they are read from PostgreSQL (ARCHITECTURE, failure handling).
 */
@Injectable()
export class PermissionsService {
  private readonly logger = new Logger(PermissionsService.name);

  constructor(
    private readonly store: AuthStore,
    private readonly cache: AuthCache,
  ) {}

  /** The matrix, from the cache when it has it. */
  async matrix(): Promise<PermissionMatrix> {
    const cached = await this.fromCache<PermissionMatrix>(MATRIX_KEY);
    if (cached) return cached;
    const matrix = await this.matrixFrom(this.store.repo);
    await this.toCache(MATRIX_KEY, matrix);
    return matrix;
  }

  /** The matrix as the database holds it, never cached (inside a transaction). */
  async matrixFrom(repo: AuthRepo): Promise<PermissionMatrix> {
    const rows = await repo.listRolePermissions();
    const matrix = Object.fromEntries(
      ASSIGNABLE_ROLES.map((role) => [
        role,
        Object.fromEntries(PERMISSION_AREAS.map((area) => [area, false])),
      ]),
    ) as PermissionMatrix;
    for (const row of rows) {
      const role = toApiRole(row.role);
      if ((ASSIGNABLE_ROLES as readonly string[]).includes(role)) {
        matrix[role as AssignableRole][row.area] = row.allowed;
      }
    }
    return matrix;
  }

  /** The areas a role may use now. The Super admin has every area. */
  async permissionsFor(role: AdminRole): Promise<PermissionArea[]> {
    if (role === 'super-admin') return [...PERMISSION_AREAS];
    const row = (await this.matrix())[role];
    return PERMISSION_AREAS.filter((area) => row[area]);
  }

  async cityAccess(userId: string, allCities: boolean): Promise<CityAccess> {
    if (allCities) return { allCities: true, cityIds: [] };
    const cached = await this.fromCache<string[]>(accessKey(userId));
    if (cached) return { allCities: false, cityIds: cached };
    const cityIds = await this.store.repo.getCityAccess(userId);
    await this.toCache(accessKey(userId), cityIds);
    return { allCities: false, cityIds };
  }

  /** Call after the matrix changes. */
  async forgetMatrix(): Promise<void> {
    await this.forget(MATRIX_KEY);
  }

  /** Call after a person's city access changes. */
  async forgetCityAccess(userId: string): Promise<void> {
    await this.forget(accessKey(userId));
  }

  private async fromCache<T>(key: string): Promise<T | undefined> {
    try {
      return (await this.cache.getJson<T | null>(key)) ?? undefined;
    } catch (err) {
      if (!(err instanceof CacheUnavailable)) throw err;
      return undefined;
    }
  }

  private async toCache(key: string, value: unknown): Promise<void> {
    try {
      await this.cache.setJsonIfAbsent(key, value, TTL_SECONDS);
    } catch (err) {
      if (!(err instanceof CacheUnavailable)) throw err;
    }
  }

  private async forget(key: string): Promise<void> {
    try {
      await this.cache.setJson(key, null, HOLD_SECONDS);
    } catch (err) {
      if (!(err instanceof CacheUnavailable)) throw err;
      // The entry expires within TTL_SECONDS anyway; say so, since a change is late until then.
      this.logger.warn({ key }, 'Cache Redis down: a cached permission may be stale for 5 minutes');
    }
  }
}
