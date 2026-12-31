'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
import { useAccount } from '@/components/session/AccountProvider';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import { savePermissions } from '@/lib/data/actions/settings';
import {
  SETTINGS_TABS,
  SETTINGS_TAB_LABELS,
  SETTINGS_TAB_PLANS,
  type SettingsTab,
} from '@/lib/data/teamRules';
import { FOCUS_RING } from '@/lib/ui';
import type {
  AssignableRole,
  City,
  PermissionArea,
  RolePermissions,
  SettingsData,
  TeamMember,
} from '@/types/team';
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

/** Menu rows: 40px tall, 4px apart. The active pill slides by one pitch per row. */
const ROW_H = 40;
const ROW_GAP = 4;

const PATH = '/settings';
/** The default tab stays out of the URL. */
const hrefFor = (tab: SettingsTab) => (tab === 'team' ? PATH : `${PATH}?tab=${tab}`);

/** Phones: brings the open section into view in the scrolling row. */
function showInRow(item: HTMLLIElement | null) {
  const row = item?.parentElement;
  if (!item || !row || row.scrollWidth <= row.clientWidth) return;
  row.scrollLeft = item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2;
}

export function parseSettingsTab(raw: string | null): SettingsTab {
  return SETTINGS_TABS.find((t) => t === raw) ?? 'team';
}

function samePermissions(a: RolePermissions, b: RolePermissions): boolean {
  return (Object.keys(a) as AssignableRole[]).every((role) =>
    (Object.keys(a[role]) as PermissionArea[]).every((area) => a[role][area] === b[role][area]),
  );
}

/*
 * Settings (18). Team, permissions, cities and unsaved permission edits live here, above the
 * tabs, so moving between tabs keeps them. Changes go through src/lib/data/actions/settings.ts:
 * to the API with CLENTO_API_URL set; in mock mode the session keeps them until a reload, so View
 * as this person and a second visit use them.
 */
export function SettingsBoard({ data, tab }: { data: SettingsData; tab: SettingsTab }) {
  const { toast } = useToast();
  const router = useRouter();
  const { changes, setTeam: keepTeam, setPermissions } = useSession();
  const { canViewAs: mock, viewAs, setViewAs, managesOwners } = useAccount();
  const [team, setTeam] = useState(changes.team ?? data.team);
  const [cities, setCities] = useState(data.cities);
  const [saved, setSaved] = useState(changes.permissions ?? data.permissions);
  const [draft, setDraft] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const dirty = !samePermissions(saved, draft);
  useBeforeUnload(dirty);

  function changeTeam(update: (list: TeamMember[]) => TeamMember[]) {
    const next = update(team);
    setTeam(next);
    if (mock) keepTeam(next);
  }

  /** A new city: listed here at once; the refresh brings it to the topbar city switcher. */
  function cityAdded(city: City) {
    setCities((list) => [...list, city]);
    router.refresh();
  }

  function toggle(role: AssignableRole, area: PermissionArea) {
    setDraft((d) => ({ ...d, [role]: { ...d[role], [area]: !d[role][area] } }));
  }

  async function save() {
    if (saving || !dirty) return;
    setSaving(true);
    const result = await savePermissions(draft, saved);
    setSaving(false);
    if (!result.ok) {
      toast({ title: 'Permissions not saved', description: result.error, variant: 'error' });
      return;
    }
    setSaved(result.value);
    setDraft(result.value);
    if (mock) setPermissions(result.value);
    if (viewAs) setViewAs(viewAs, result.value);
    // Permissions are read on every request (route list, question 4), not kept in the token.
    toast({
      title: 'Permissions saved',
      description: 'They apply straight away, including to people signed in now.',
    });
  }

  const team3 = tab === 'team';
  const index = SETTINGS_TABS.indexOf(tab);
  return (
    <>
      {/*
       * 1440, rail closed: cards at y 141; 240px menu, then 704:320 content and cities, 23px apart.
       * The menu keeps one width on every tab, so switching tabs never moves it or the content.
       */}
      <div className="@container mt-1">
        <div
          className={cn(
            'grid grid-cols-[minmax(0,1fr)] items-start gap-[23px] phone:gap-3.5',
            '@min-[760px]:grid-cols-[200px_minmax(0,1fr)] @min-[900px]:grid-cols-[240px_minmax(0,1fr)] phone:grid-cols-[minmax(0,1fr)]!',
            team3 && '@min-[1180px]:grid-cols-[240px_minmax(0,704fr)_minmax(0,320fr)]',
          )}
        >
          <Card
            as="nav"
            aria-label="Settings sections"
            padded={false}
            className="p-3 phone:rounded-full phone:p-1.5"
          >
            {/* Phones: one row that scrolls sideways. */}
            <ul
              className="scroll-hidden relative grid phone:flex phone:overflow-x-auto phone:rounded-full"
              style={{ gap: ROW_GAP }}
            >
              {/* Ink pill behind the active row; slides to the new row (same easing as the rail). */}
              <span
                aria-hidden
                className="absolute inset-x-0 top-0 rounded-full bg-ink shadow-[0_6px_14px_-8px_var(--color-black)] transition-transform duration-(--speed-move) ease-settle motion-reduce:transition-none phone:hidden"
                style={{ height: ROW_H, transform: `translateY(${index * (ROW_H + ROW_GAP)}px)` }}
              />
              {SETTINGS_TABS.map((t) => {
                const TabIcon = TAB_ICONS[t];
                const active = t === tab;
                return (
                  <li
                    key={t}
                    ref={active ? showInRow : undefined}
                    className="relative phone:shrink-0"
                  >
                    <Link
                      href={hrefFor(t)}
                      scroll={false}
                      aria-current={active ? 'page' : undefined}
                      style={{ height: ROW_H }}
                      className={cn(
                        'group flex items-center gap-3 rounded-full px-3.5 text-[14px] transition-colors duration-200 phone:gap-2 phone:text-[13px] touch:h-11!',
                        active
                          ? 'font-semibold text-on-ink delay-100 phone:bg-ink phone:delay-0'
                          : 'text-ink/70 hover:bg-mist hover:text-ink',
                        FOCUS_RING,
                      )}
                    >
                      <TabIcon
                        size={18}
                        weight="duotone"
                        aria-hidden
                        className={cn(
                          'shrink-0 transition-transform duration-200 motion-reduce:transition-none',
                          !active && 'group-hover:translate-x-0.5',
                        )}
                      />
                      <span className="truncate">{SETTINGS_TAB_LABELS[t]}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>

          {tab === 'team' ? (
            <>
              <div key="team" className="pane-enter grid min-w-0 gap-[23px] phone:gap-3.5">
                <TeamCard
                  team={team}
                  cities={cities}
                  roles={data.roles}
                  stores={data.stores}
                  managesOwners={managesOwners}
                  permissions={saved}
                  onChange={changeTeam}
                />
                <PermissionsCard
                  value={draft}
                  roles={data.roles}
                  areas={data.areas}
                  readOnly={!managesOwners}
                  onToggle={toggle}
                />
              </div>
              <div className="pane-enter min-w-0 @min-[760px]:col-start-2 @min-[1180px]:col-start-3 @min-[1180px]:row-start-1 phone:col-start-1!">
                <CitiesCard cities={cities} onAdd={cityAdded} />
              </div>
            </>
          ) : tab === 'cities' ? (
            <div key="cities" className="pane-enter min-w-0">
              <CitiesCard cities={cities} size="large" onAdd={cityAdded} />
            </div>
          ) : (
            <div key={tab} className="pane-enter min-w-0">
              <PlannedSection
                title={SETTINGS_TAB_LABELS[tab]}
                description={SETTINGS_TAB_PLANS[tab]}
              />
            </div>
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
