'use client';

import { Card } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import {
  PERMISSION_AREA_LABELS,
  ROLE_COLUMN_LABELS,
  ROLE_LABELS,
  OWNERS_ONLY,
  isLockedPermission,
} from '@/lib/data/teamRules';
import type { AssignableRole, PermissionArea, RolePermissions } from '@/types/team';

/*
 * Role permissions (18): which areas each role can see and change.
 * This is a UI only. The matrix is not enforced anywhere in the browser; the backend must check
 * every request against the saved permissions once it exists.
 */
export function PermissionsCard({
  value,
  roles,
  areas,
  readOnly,
  onToggle,
}: {
  value: RolePermissions;
  roles: readonly AssignableRole[];
  areas: readonly PermissionArea[];
  /** Not the Super admin or a Main admin: the matrix shows, but nothing in it can change. */
  readOnly: boolean;
  onToggle: (role: AssignableRole, area: PermissionArea) => void;
}) {
  return (
    <Card as="section" aria-labelledby="permissions-title" className="min-w-0">
      <h2 id="permissions-title" className="text-[15px] leading-tight font-bold">
        Role permissions
      </h2>
      <p id="permissions-hint" className="mt-[3px] text-[11px] text-muted">
        {readOnly
          ? 'What each role can see and change. Only the Super admin or a Main admin can edit this.'
          : 'Edit what each role can see and change'}
      </p>
      <div className="mt-[13px] overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-[13px] phone:min-w-0">
          <caption className="sr-only">
            Role permissions: one row per area, one column per role
          </caption>
          <thead>
            <tr className="h-[34px] border-b border-line">
              <th
                scope="col"
                className="pl-2.5 text-left text-[11px] font-semibold tracking-[0.08em] text-muted uppercase phone:pl-0"
              >
                Area
              </th>
              {roles.map((role) => (
                <th
                  key={role}
                  scope="col"
                  className="w-[15%] text-center text-[11px] font-semibold tracking-[0.08em] text-muted uppercase max-[359px]:px-0 phone:w-auto phone:px-0.5 phone:tracking-normal phone:normal-case"
                >
                  {ROLE_COLUMN_LABELS[role]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {areas.map((area) => (
              <tr key={area} className="h-[45px] border-b border-line-soft">
                <th scope="row" className="pl-2.5 text-left font-normal phone:pl-0">
                  {PERMISSION_AREA_LABELS[area]}
                </th>
                {roles.map((role) => {
                  const locked = isLockedPermission(role, area);
                  return (
                    <td key={role} className="text-center">
                      <label className="inline-flex max-[359px]:w-9! touch:size-11 touch:items-center touch:justify-center">
                        <Checkbox
                          size="sm"
                          look="solid"
                          checked={value[role][area]}
                          disabled={locked || readOnly}
                          onChange={() => onToggle(role, area)}
                          aria-label={`${ROLE_LABELS[role]} can use ${PERMISSION_AREA_LABELS[area]}`}
                          aria-describedby={locked ? 'permissions-locked' : undefined}
                          title={
                            readOnly
                              ? OWNERS_ONLY
                              : locked
                                ? 'Main admins always keep Settings.'
                                : undefined
                          }
                        />
                      </label>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p id="permissions-locked" className="mt-3 text-[11px] text-muted">
        Main admins always keep Settings, so someone can manage roles.
      </p>
    </Card>
  );
}
