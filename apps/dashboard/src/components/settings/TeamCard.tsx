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
import { ModalPresence } from '@/components/ui/Presence';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import {
  changeMemberRole,
  inviteMember,
  removeMember,
  resendInvite,
  resetTwoFactor,
} from '@/lib/data/actions/settings';
import {
  OWNERS_ONLY,
  ROLE_LABELS,
  accessLabel,
  changeRoleBlockedReason,
  inviteEmailError,
  newRoleError,
  removeBlockedReason,
  rolesToGive,
} from '@/lib/data/teamRules';
import type { AssignableRole, City, TeamAccess, TeamMember } from '@/types/team';

/** 18: AT and VN ink, RS and DM graphite, PK light. Repeats for longer lists. */
const AVATAR_TONES: AvatarTone[] = ['ink', 'graphite', 'mist', 'ink', 'graphite'];

interface TeamCardProps {
  team: TeamMember[];
  cities: City[];
  /** The Super admin and Owners: may invite, change and remove Owners. */
  managesOwners: boolean;
  /** The parent's state setter, so Undo can work on the latest list. */
  onChange: Dispatch<SetStateAction<TeamMember[]>>;
}

/**
 * Team members (18): who can sign in, their role and city access, with invite and row menus.
 * Each change goes through src/lib/data/actions/settings.ts (the API, or mock answers), and the
 * list shows what came back. Removing someone ends their sessions, so it has no Undo: invite them
 * again instead.
 */
export function TeamCard({ team, cities, managesOwners, onChange }: TeamCardProps) {
  const { toast } = useToast();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const [resetting, setResetting] = useState<TeamMember | null>(null);
  const [changing, setChanging] = useState<TeamMember | null>(null);
  const [busy, setBusy] = useState(false);

  const failed = (title: string, error: string) =>
    toast({ title, description: error, variant: 'error' });

  async function remove(member: TeamMember) {
    if (busy) return;
    setBusy(true);
    const result = await removeMember(member);
    setBusy(false);
    setRemoving(null);
    if (!result.ok)
      return failed(member.invited ? 'Invite not cancelled' : 'Member not removed', result.error);
    onChange((list) => list.filter((m) => m.id !== member.id));
    toast(
      member.invited
        ? {
            title: 'Invite cancelled',
            description: `The link sent to ${member.email} no longer works.`,
          }
        : { title: 'Member removed', description: `${member.name} no longer has access.` },
    );
  }

  async function resend(member: TeamMember) {
    const result = await resendInvite(member.id);
    if (!result.ok) return failed('Invite not sent', result.error);
    toast({
      title: 'Invite sent again',
      description: `${member.email} has a new link. The old one no longer works.`,
    });
  }

  async function reset(member: TeamMember) {
    if (busy) return;
    setBusy(true);
    const result = await resetTwoFactor(member.id);
    setBusy(false);
    setResetting(null);
    if (!result.ok) return failed('Two-step sign-in not reset', result.error);
    toast({
      title: 'Two-step sign-in reset',
      description: `${member.name} is signed out and sets up an authenticator at their next sign-in.`,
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
    { key: 'email', phone: 'plain', header: 'Email', width: '21.6%' },
    {
      key: 'role',
      phone: 'plain',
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
      phone: 'plain',
      header: 'Access',
      width: '16%',
      render: (m) => accessLabel(m.access, cities),
    },
    {
      key: 'actions',
      phone: 'aside',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      render: (m) => {
        const ownerBlocked = m.role === 'owner' && !managesOwners ? OWNERS_ONLY : null;
        const roleBlocked = ownerBlocked ?? changeRoleBlockedReason(m);
        const removeBlocked = ownerBlocked ?? removeBlockedReason(m, team);
        const resetBlocked =
          m.role === 'super-admin'
            ? "Only the seed command resets the Super admin's sign-in."
            : ownerBlocked;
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
              m.invited
                ? {
                    id: 'resend',
                    label: 'Resend invite',
                    disabled: ownerBlocked !== null,
                    disabledReason: ownerBlocked ?? undefined,
                    onSelect: () => void resend(m),
                  }
                : {
                    id: 'reset-2fa',
                    label: 'Reset two-step sign-in',
                    disabled: resetBlocked !== null,
                    disabledReason: resetBlocked ?? undefined,
                    onSelect: () => setResetting(m),
                  },
              {
                id: 'remove',
                label: m.invited ? 'Cancel invite' : 'Remove',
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

      <ModalPresence open={inviteOpen}>
        <InviteDialog
          team={team}
          cities={cities}
          roles={rolesToGive(managesOwners)}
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
      </ModalPresence>

      <Modal
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={
          removing?.invited
            ? `Cancel the invite to ${removing.email}?`
            : removing
              ? `Remove ${removing.name}?`
              : 'Remove member?'
        }
        description={
          removing?.invited
            ? 'The link in their email stops working. You can invite them again later.'
            : 'They are signed out and lose access to the dashboard straight away. You can invite them again later.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setRemoving(null)} disabled={busy}>
              Keep
            </Button>
            <Button loading={busy} onClick={() => removing && remove(removing)}>
              {removing?.invited ? 'Cancel invite' : 'Remove'}
            </Button>
          </>
        }
      />

      <Modal
        open={resetting !== null}
        onClose={() => setResetting(null)}
        title={
          resetting ? `Reset two-step sign-in for ${resetting.name}?` : 'Reset two-step sign-in?'
        }
        description="Use this when they lose their phone. They are signed out, their authenticator and recovery codes stop working, and they set up a new authenticator at their next sign-in."
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetting(null)} disabled={busy}>
              Cancel
            </Button>
            <Button loading={busy} onClick={() => resetting && reset(resetting)}>
              Reset
            </Button>
          </>
        }
      />

      <ModalPresence open={changing !== null}>
        {changing && (
          <ChangeRoleDialog
            member={changing}
            team={team}
            roles={rolesToGive(managesOwners)}
            onClose={() => setChanging(null)}
            onSaved={(member) => {
              onChange((list) => list.map((m) => (m.id === member.id ? member : m)));
              setChanging(null);
              toast({
                title: 'Role changed',
                description: `${member.name} is now ${ROLE_LABELS[member.role]}.`,
              });
            }}
          />
        )}
      </ModalPresence>
    </Card>
  );
}

function ChangeRoleDialog({
  member,
  team,
  roles,
  onClose,
  onSaved,
}: {
  member: TeamMember;
  team: TeamMember[];
  roles: readonly AssignableRole[];
  onClose: () => void;
  onSaved: (member: TeamMember) => void;
}) {
  const start = member.role === 'super-admin' ? 'owner' : member.role;
  const [role, setRole] = useState<AssignableRole>(start);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const error = newRoleError(member, role, team) ?? serverError;
  const formId = `change-role-${member.id}`;

  async function save() {
    if (saving || role === start || newRoleError(member, role, team)) return;
    setSaving(true);
    const result = await changeMemberRole(member, role);
    setSaving(false);
    if (result.ok) onSaved(result.value);
    else setServerError(result.error);
  }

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
          <Button
            type="submit"
            form={formId}
            loading={saving}
            disabled={role === start || error !== null}
          >
            Save role
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Field label="Role" error={error ?? undefined} spacing="none">
          {(p) => (
            <Select
              {...p}
              value={role}
              onChange={(e) => {
                setRole(e.target.value as AssignableRole);
                setServerError(null);
              }}
            >
              {roles.map((r) => (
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
  roles,
  onClose,
  onInvite,
}: {
  team: TeamMember[];
  cities: City[];
  roles: readonly AssignableRole[];
  onClose: () => void;
  onInvite: (member: TeamMember) => void;
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AssignableRole>('operations');
  const [access, setAccess] = useState<TeamAccess>('all');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const error = (submitted ? inviteEmailError(email, team) : null) ?? serverError;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    setSubmitted(true);
    setServerError(null);
    if (inviteEmailError(email, team)) {
      // Email is the only field that can be invalid, so it is always the first one.
      emailRef.current?.focus();
      return;
    }
    setSending(true);
    const result = await inviteMember({ email: email.trim(), role, access });
    setSending(false);
    if (result.ok) return onInvite(result.value);
    // The API's messages are safe to show; most are about the email (EMAIL_TAKEN, VALIDATION).
    setServerError(result.fields?.email ?? result.fields?.cityIds ?? result.error);
    emailRef.current?.focus();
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
              onChange={(e) => {
                setEmail(e.target.value);
                setServerError(null);
              }}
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
                {roles.map((r) => (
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
