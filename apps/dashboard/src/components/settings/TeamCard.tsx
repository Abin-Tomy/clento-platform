'use client';

import { useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { DotsThree, Plus } from '@phosphor-icons/react/ssr';
import { Avatar, initialsOf, type AvatarTone } from '@/components/ui/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Menu } from '@/components/ui/Menu';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import {
  ASSIGNABLE_ROLES,
  ROLE_LABELS,
  accessLabel,
  changeRoleBlockedReason,
  inviteEmailError,
  inviteName,
  newRoleError,
  removeBlockedReason,
} from '@/lib/data/teamRules';
import type { AssignableRole, City, TeamAccess, TeamMember } from '@/types/team';

/** Invites take about this long to "send" (mock: nothing leaves the browser). */
const INVITE_MS = 200;

/** 18: AT and VN ink, RS and DM graphite, PK light. Repeats for longer lists. */
const AVATAR_TONES: AvatarTone[] = ['ink', 'graphite', 'mist', 'ink', 'graphite'];

interface TeamCardProps {
  team: TeamMember[];
  cities: City[];
  /** The parent's state setter, so Undo can work on the latest list. */
  onChange: Dispatch<SetStateAction<TeamMember[]>>;
}

/** Team members (18): who can sign in, their role and city access, with invite and row menus. */
export function TeamCard({ team, cities, onChange }: TeamCardProps) {
  const { toast } = useToast();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const [changing, setChanging] = useState<TeamMember | null>(null);

  function remove(member: TeamMember) {
    const at = team.findIndex((m) => m.id === member.id);
    onChange((list) => list.filter((m) => m.id !== member.id));
    setRemoving(null);
    toast({
      title: 'Member removed',
      description: `${member.name} no longer has access.`,
      actionLabel: 'Undo',
      // Back in its old place, unless it was already put back.
      onAction: () =>
        onChange((list) => {
          if (list.some((m) => m.id === member.id)) return list;
          const next = [...list];
          next.splice(Math.min(at, next.length), 0, member);
          return next;
        }),
    });
  }

  const columns: DataTableColumn<TeamMember>[] = [
    {
      key: 'name',
      header: 'Member',
      width: '29%',
      render: (m) => (
        <span className="flex items-center gap-2">
          <Avatar
            name={m.name}
            aria-hidden
            initials={initialsOf(m.name)}
            size={34}
            tone={AVATAR_TONES[team.indexOf(m) % AVATAR_TONES.length]}
          />
          <span className="truncate font-bold">{m.name}</span>
          {m.invited && (
            <Chip variant="accent" size="compact">
              Invited
            </Chip>
          )}
        </span>
      ),
    },
    { key: 'email', header: 'Email', width: '21.6%' },
    {
      key: 'role',
      header: 'Role',
      width: '25.6%',
      render: (m) => (
        <Chip dot variant="neutral">
          {ROLE_LABELS[m.role]}
        </Chip>
      ),
    },
    {
      key: 'access',
      header: 'Access',
      width: '16%',
      render: (m) => accessLabel(m.access, cities),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      render: (m) => {
        const roleBlocked = changeRoleBlockedReason(m);
        const removeBlocked = removeBlockedReason(m, team);
        return (
          <Menu
            label={`Actions for ${m.name}`}
            align="end"
            width={200}
            items={[
              {
                id: 'role',
                label: 'Change role',
                disabled: roleBlocked !== null,
                disabledReason: roleBlocked ?? undefined,
                onSelect: () => setChanging(m),
              },
              {
                id: 'remove',
                label: 'Remove',
                danger: true,
                disabled: removeBlocked !== null,
                disabledReason: removeBlocked ?? undefined,
                onSelect: () => setRemoving(m),
              },
            ]}
            trigger={(props) => (
              <IconButton
                {...props}
                icon={DotsThree}
                weight="bold"
                variant="ghost"
                size="sm"
                aria-label={`Actions for ${m.name}`}
              />
            )}
          />
        );
      },
    },
  ];

  return (
    <Card as="section" aria-labelledby="team-title" className="min-w-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="team-title" className="text-[15px] leading-tight font-bold">
            Team members
          </h2>
          <p className="mt-[3px] text-[11px] text-muted">Who can sign in and what they can do</p>
        </div>
        <Button size="sm" onClick={() => setInviteOpen(true)}>
          <Plus size={16} weight="bold" aria-hidden />
          Invite member
        </Button>
      </div>
      <DataTable
        className="mt-[13px]"
        columns={columns}
        rows={team}
        getRowId={(m) => m.id}
        caption="Team members, their role and city access"
        rowSize="airy"
        minWidth="min-w-[640px]"
      />

      {inviteOpen && (
        <InviteDialog
          team={team}
          cities={cities}
          onClose={() => setInviteOpen(false)}
          onInvite={(member) => {
            onChange((list) => [...list, member]);
            setInviteOpen(false);
            toast({
              title: 'Invite sent',
              description: `${member.email} can join as ${ROLE_LABELS[member.role]}.`,
            });
          }}
        />
      )}

      <Modal
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={removing ? `Remove ${removing.name}?` : 'Remove member?'}
        description="They lose access to the dashboard straight away. You can invite them again later."
        footer={
          <>
            <Button variant="secondary" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button onClick={() => removing && remove(removing)}>Remove</Button>
          </>
        }
      />

      {changing && (
        <ChangeRoleDialog
          member={changing}
          team={team}
          onClose={() => setChanging(null)}
          onSave={(role) => {
            onChange((list) => list.map((m) => (m.id === changing.id ? { ...m, role } : m)));
            setChanging(null);
            toast({
              title: 'Role changed',
              description: `${changing.name} is now ${ROLE_LABELS[role]}.`,
            });
          }}
        />
      )}
    </Card>
  );
}

function ChangeRoleDialog({
  member,
  team,
  onClose,
  onSave,
}: {
  member: TeamMember;
  team: TeamMember[];
  onClose: () => void;
  onSave: (role: AssignableRole) => void;
}) {
  const start = member.role === 'super-admin' ? 'owner' : member.role;
  const [role, setRole] = useState<AssignableRole>(start);
  const error = newRoleError(member, role, team);
  const formId = `change-role-${member.id}`;
  return (
    <Modal
      open
      onClose={onClose}
      title="Change role"
      description={`${member.name}, ${member.email}`}
      maxWidth={420}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={role === start || error !== null}>
            Save role
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          if (role !== start && !error) onSave(role);
        }}
      >
        <Field label="Role" error={error ?? undefined} spacing="none">
          {(p) => (
            <Select {...p} value={role} onChange={(e) => setRole(e.target.value as AssignableRole)}>
              {ASSIGNABLE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </form>
    </Modal>
  );
}

function InviteDialog({
  team,
  cities,
  onClose,
  onInvite,
}: {
  team: TeamMember[];
  cities: City[];
  onClose: () => void;
  onInvite: (member: TeamMember) => void;
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AssignableRole>('operations');
  const [access, setAccess] = useState<TeamAccess>('all');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const error = submitted ? inviteEmailError(email, team) : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    setSubmitted(true);
    if (inviteEmailError(email, team)) {
      // Email is the only field that can be invalid, so it is always the first one.
      emailRef.current?.focus();
      return;
    }
    setSending(true);
    setTimeout(() => {
      const clean = email.trim();
      onInvite({
        id: `inv-${clean.toLowerCase()}`,
        name: inviteName(clean),
        email: clean,
        role,
        access,
        invited: true,
      });
    }, INVITE_MS);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Invite member"
      description="They get an email with a link to set up their sign-in."
      maxWidth={440}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="invite-form" loading={sending}>
            Send invite
          </Button>
        </>
      }
    >
      <form id="invite-form" noValidate onSubmit={submit}>
        <Field label="Email" error={error ?? undefined}>
          {(p) => (
            <Input
              {...p}
              ref={emailRef}
              type="email"
              autoComplete="off"
              placeholder="name@company.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Role" spacing="none">
            {(p) => (
              <Select
                {...p}
                value={role}
                onChange={(e) => setRole(e.target.value as AssignableRole)}
              >
                {ASSIGNABLE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Access" spacing="none">
            {(p) => (
              <Select {...p} value={access} onChange={(e) => setAccess(e.target.value)}>
                <option value="all">All cities</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id} disabled={c.status !== 'live'}>
                    {c.status === 'live' ? c.name : `${c.name} (planned)`}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
      </form>
    </Modal>
  );
}
