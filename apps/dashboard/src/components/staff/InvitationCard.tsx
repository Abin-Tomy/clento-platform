'use client';

import { useState } from 'react';
import { CheckCircle, PaperPlaneTilt } from '@phosphor-icons/react/ssr';
import { Timeline } from '@/components/detail/parts';
import { FormSection } from '@/components/form/FormSection';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ModalPresence } from '@/components/ui/Presence';
import { useToast } from '@/components/ui/Toast';
import { canInvite } from '@/lib/data/staffRules';
import { CHANNEL_LABELS } from '@/lib/data/storeRules';
import { formatDate } from '@/lib/format';
import type { CustomerStaff } from '@/types/staff';
import { InviteDialog } from './InviteDialog';
import { INVITATION_CHIP } from './labels';

/**
 * Where a customer's worker stands with Clento: added, enrolled in the staff app, invited, and
 * what they answered. Each step opens the next; nobody is invited before they enrolled.
 */
export function InvitationCard({ person: p }: { person: CustomerStaff }) {
  const { baseline, changeCustomerStaff } = useSession();
  const { toast } = useToast();
  const [inviting, setInviting] = useState(false);
  const { status, channel, sentOn } = p.invitation;
  const chip = INVITATION_CHIP[status];

  function answer(next: 'interested' | 'declined') {
    changeCustomerStaff(p.id, {
      enrolledOn: p.enrolledOn,
      invitation: { ...p.invitation, status: next },
    });
    toast({
      title:
        next === 'interested'
          ? `${p.name} wants to work with Clento`
          : `${p.name} is not interested for now`,
    });
  }

  return (
    <FormSection
      title="Working with Clento"
      action={
        <Chip dot variant={chip.variant}>
          {chip.label}
        </Chip>
      }
    >
      <Timeline
        items={[
          { key: 'added', title: `Added by ${p.customerName}`, detail: formatDate(p.addedOn) },
          {
            key: 'enrolled',
            title: 'Enrolled in the Clento staff app',
            detail: p.enrolledOn ? formatDate(p.enrolledOn) : 'Needed before an invitation',
            done: p.enrolledOn !== null,
          },
          {
            key: 'sent',
            title: 'Invitation sent',
            detail:
              sentOn && channel
                ? `${formatDate(sentOn)}, by ${CHANNEL_LABELS[channel]}`
                : 'By WhatsApp or email',
            done: sentOn !== null,
          },
          {
            key: 'answer',
            title:
              status === 'interested'
                ? 'Said yes'
                : status === 'declined'
                  ? 'Said no for now'
                  : 'Answer',
            done: status === 'interested' || status === 'declined',
          },
        ]}
      />
      <div className="mt-4 flex flex-wrap gap-2">
        {p.enrolledOn === null && (
          <Button
            size="sm"
            icon={CheckCircle}
            onClick={() => {
              changeCustomerStaff(p.id, {
                enrolledOn: baseline.today,
                invitation: p.invitation,
              });
              toast({ title: `${p.name} is enrolled`, description: 'You can invite them now.' });
            }}
          >
            Mark as enrolled
          </Button>
        )}
        {status === 'sent' && (
          <>
            <Button size="sm" onClick={() => answer('interested')}>
              Interested
            </Button>
            <Button size="sm" variant="secondary" onClick={() => answer('declined')}>
              Not interested
            </Button>
          </>
        )}
        {(p.enrolledOn === null || canInvite(p)) && (
          <Button
            size="sm"
            variant={p.enrolledOn === null ? 'secondary' : 'primary'}
            icon={PaperPlaneTilt}
            disabled={p.enrolledOn === null}
            onClick={() => setInviting(true)}
          >
            {status === 'declined' ? 'Invite again' : 'Send invitation'}
          </Button>
        )}
      </div>
      <ModalPresence open={inviting}>
        <InviteDialog person={p} onClose={() => setInviting(false)} />
      </ModalPresence>
    </FormSection>
  );
}
