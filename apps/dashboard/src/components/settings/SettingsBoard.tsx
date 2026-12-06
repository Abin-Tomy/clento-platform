'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Icon } from '@phosphor-icons/react';
import {
  Bell,
  FileText,
  Gear,
  MapPin,
  ShieldCheck,
  UserCircle,
  Wallet,
} from '@phosphor-icons/react/ssr';
import { ActionBar } from '@/components/form/ActionBar';
import { useBeforeUnload } from '@/components/form/useBeforeUnload';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import {
  SETTINGS_TABS,
  SETTINGS_TAB_LABELS,
  SETTINGS_TAB_PLANS,
  type SettingsTab,
} from '@/lib/data/teamRules';
import { FOCUS_RING } from '@/lib/ui';
import type { AssignableRole, PermissionArea, RolePermissions, SettingsData } from '@/types/team';
import { CitiesCard } from './CitiesCard';
import { PermissionsCard } from './PermissionsCard';
import { PlannedSection } from './PlannedSection';
import { TeamCard } from './TeamCard';

const TAB_ICONS: Record<SettingsTab, Icon> = {
  team: UserCircle,
  cities: MapPin,
  invoices: FileText,
  payments: Wallet,
  notifications: Bell,
  security: ShieldCheck,
  general: Gear,
};

/** Saving permissions takes about this long (mock: nothing is sent). */
const SAVE_MS = 400;

const PATH = '/settings';
/** The default tab stays out of the URL. */
const hrefFor = (tab: SettingsTab) => (tab === 'team' ? PATH : `${PATH}?tab=${tab}`);

export function parseSettingsTab(raw: string | null): SettingsTab {
  return SETTINGS_TABS.find((t) => t === raw) ?? 'team';
}

function samePermissions(a: RolePermissions, b: RolePermissions): boolean {
  return (Object.keys(a) as AssignableRole[]).every((role) =>
    (Object.keys(a[role]) as PermissionArea[]).every((area) => a[role][area] === b[role][area]),
  );
}

/*
 * Settings (18). Team, permissions and their unsaved edits live here, above the tabs, so moving
 * between tabs keeps them. Nothing is sent anywhere: a reload restores the mock data.
 */
export function SettingsBoard({ data, tab }: { data: SettingsData; tab: SettingsTab }) {
  const { toast } = useToast();
  const [team, setTeam] = useState(data.team);
  const [saved, setSaved] = useState(data.permissions);
  const [draft, setDraft] = useState(data.permissions);
  const [saving, setSaving] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const dirty = !samePermissions(saved, draft);
  useBeforeUnload(dirty);

  function toggle(role: AssignableRole, area: PermissionArea) {
    setDraft((d) => ({ ...d, [role]: { ...d[role], [area]: !d[role][area] } }));
  }

  function save() {
    if (saving || !dirty) return;
    setSaving(true);
    setTimeout(() => {
      setSaved(draft);
      setSaving(false);
      toast({ title: 'Permissions saved', description: 'New sign-ins use the updated roles.' });
    }, SAVE_MS);
  }

  const team3 = tab === 'team';
  return (
    <>
      {/* 1440, rail closed: cards at y 141; 229px menu, 704px content, 320px cities, 23px apart. */}
      <div className="@container mt-3">
        <div
          className={cn(
            'grid grid-cols-[minmax(0,1fr)] items-start gap-[23px]',
            '@min-[760px]:grid-cols-[229px_minmax(0,1fr)]',
            team3 && '@min-[1180px]:grid-cols-[minmax(0,229fr)_minmax(0,704fr)_minmax(0,320fr)]',
          )}
        >
          <Card as="nav" aria-label="Settings sections" className="p-3">
            <ul className="grid gap-[2px]">
              {SETTINGS_TABS.map((t) => {
                const TabIcon = TAB_ICONS[t];
                const active = t === tab;
                return (
                  <li key={t}>
                    <Link
                      href={hrefFor(t)}
                      scroll={false}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex h-[31px] items-center gap-[13px] rounded-full px-3 text-[14px]',
                        active ? 'bg-cream font-bold' : 'hover:bg-mist',
                        FOCUS_RING,
                      )}
                    >
                      <TabIcon size={16} weight="duotone" aria-hidden className="shrink-0" />
                      {SETTINGS_TAB_LABELS[t]}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>

          {tab === 'team' ? (
            <>
              <div className="grid min-w-0 gap-[23px]">
                <TeamCard team={team} cities={data.cities} onChange={setTeam} />
                <PermissionsCard value={draft} onToggle={toggle} />
              </div>
              <div className="min-w-0 @min-[760px]:col-start-2 @min-[1180px]:col-start-3 @min-[1180px]:row-start-1">
                <CitiesCard cities={data.cities} />
              </div>
            </>
          ) : tab === 'cities' ? (
            <CitiesCard cities={data.cities} size="large" />
          ) : (
            <PlannedSection
              title={SETTINGS_TAB_LABELS[tab]}
              description={SETTINGS_TAB_PLANS[tab]}
            />
          )}
        </div>
      </div>

      <ActionBar open={dirty} message="Unsaved permission changes">
        <Button variant="secondary" onClick={() => setDiscardOpen(true)} disabled={saving}>
          Cancel
        </Button>
        <Button variant="accent" loading={saving} onClick={save}>
          Save
        </Button>
      </ActionBar>

      <Modal
        open={discardOpen}
        onClose={() => setDiscardOpen(false)}
        title="Discard changes?"
        description="Your edits to role permissions have not been saved. Discarding them cannot be undone."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDiscardOpen(false)}>
              Keep editing
            </Button>
            <Button
              onClick={() => {
                setDraft(saved);
                setDiscardOpen(false);
              }}
            >
              Discard
            </Button>
          </>
        }
      />
    </>
  );
}
