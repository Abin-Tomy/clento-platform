'use client';

import { useId, useState } from 'react';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { invitationMessage } from '@/lib/data/staffRules';
import { CHANNEL_LABELS } from '@/lib/data/storeRules';
import { openMessage } from '@/lib/messageLink';
import type { CustomerStaff, InviteChannel } from '@/types/staff';

/**
 * Asks a customer's worker, by WhatsApp or email, if they want to work with Clento too. It is
 * recorded as sent and opens in WhatsApp or the mail app, because sending from here is not
 * connected yet.
 */
export function InviteDialog({
  person: p,
  onClose,
}: {
  person: CustomerStaff;
  onClose: () => void;
}) {
  const formId = useId();
  const { baseline, changeCustomerStaff } = useSession();
  const { toast } = useToast();
  const [channel, setChannel] = useState<InviteChannel>('whatsapp');
  const [message, setMessage] = useState(() => invitationMessage(p));
  const [submitted, setSubmitted] = useState(false);

  function send() {
    setSubmitted(true);
    if (!message.trim()) return;
    changeCustomerStaff(p.id, {
      enrolledOn: p.enrolledOn,
      invitation: { status: 'sent', channel, sentOn: baseline.today },
    });
    openMessage(channel, message.trim(), {
      phone: p.phone,
      email: p.email,
      subject: 'Work with Clento',
    });
    toast({
      title: `Invitation for ${p.name} is ready`,
      description: `Press send in ${CHANNEL_LABELS[channel]}.`,
    });
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      maxWidth={520}
      title={`Invite ${p.name}`}
      description={`Works for ${p.customerName}. Ask if they want to work with Clento too.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            Open in {CHANNEL_LABELS[channel]}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        className="grid gap-3"
      >
        <Field
          spacing="none"
          label="Send by"
          hint={channel === 'whatsapp' ? `To ${p.phone}` : `To ${p.email}`}
        >
          {(f) => (
            <Select
              {...f}
              value={channel}
              onChange={(e) => setChannel(e.target.value as InviteChannel)}
              options={(['whatsapp', 'email'] as const).map((c) => ({
                value: c,
                label: CHANNEL_LABELS[c],
              }))}
            />
          )}
        </Field>
        <Field
          spacing="none"
          label="Message"
          error={submitted && !message.trim() ? 'Write a message.' : undefined}
        >
          {(f) => (
            <Textarea
              {...f}
              rows={8}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}
