'use client';

import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { CHANNEL_LABELS } from '@/lib/data/storeRules';
import { openMessage } from '@/lib/messageLink';
import type { MessageChannel } from '@/types/store';

/**
 * A message to a customer, written for them and ready to change. It opens in WhatsApp or the mail
 * app to be sent by hand: sending from here is not connected yet.
 */
export function MessageDialog({
  title,
  description,
  subject,
  text,
  phone,
  email,
  onSent,
  onClose,
}: {
  title: string;
  description: string;
  subject: string;
  text: string;
  phone: string | null;
  email: string | null;
  onSent?: () => void;
  onClose: () => void;
}) {
  const formId = useId();
  const { toast } = useToast();
  const [channel, setChannel] = useState<MessageChannel>(phone ? 'whatsapp' : 'email');
  const [message, setMessage] = useState(text);
  const [submitted, setSubmitted] = useState(false);

  function send() {
    setSubmitted(true);
    if (!message.trim()) return;
    openMessage(channel, message.trim(), {
      phone: phone ?? '',
      email: email ?? '',
      subject,
    });
    toast({ title: 'Message ready', description: `Press send in ${CHANNEL_LABELS[channel]}.` });
    onSent?.();
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      maxWidth={520}
      title={title}
      description={description}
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
          hint={`To ${(channel === 'whatsapp' ? phone : email) ?? 'nobody yet: no contact on record'}`}
        >
          {(f) => (
            <Select
              {...f}
              value={channel}
              onChange={(e) => setChannel(e.target.value as MessageChannel)}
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
              rows={11}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}
