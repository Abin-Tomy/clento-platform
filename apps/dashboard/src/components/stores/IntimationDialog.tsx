'use client';

import { useId, useState } from 'react';
import { focusFirstError } from '@/components/form/focusFirstError';
import { useAccount } from '@/components/session/AccountProvider';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { parseQuantity } from '@/lib/data/receiptRules';
import { CHANNEL_LABELS, nextIntimationId, restockMessage } from '@/lib/data/storeRules';
import { ROLE_LABELS } from '@/lib/data/teamRules';
import { formatNumber } from '@/lib/format';
import { openMessage } from '@/lib/messageLink';
import type {
  MessageChannel,
  Store,
  StoreContact,
  StoreIntimation,
  StoreItem,
} from '@/types/store';

/** Who restocks stores, in the order they are offered. */
const RECIPIENTS = ['inventory', 'owner', 'super-admin', 'operations'];

/**
 * Send intimation: a store asks for stock. Quantities start at the suggested ones, and the
 * message follows them until it is edited by hand. Saving keeps it in Messages sent and opens it
 * in WhatsApp or the mail app, because sending from here is not connected yet.
 */
export function IntimationDialog({
  store,
  items,
  warehouse,
  contacts,
  all,
  onClose,
}: {
  store: Store;
  items: StoreItem[];
  warehouse: Map<string, number>;
  contacts: StoreContact[];
  all: StoreIntimation[];
  onClose: () => void;
}) {
  const formId = useId();
  const { user } = useAccount();
  const { baseline, addIntimation } = useSession();
  const { toast } = useToast();
  const people = contacts
    .filter((c) => RECIPIENTS.includes(c.role))
    .sort((a, b) => RECIPIENTS.indexOf(a.role) - RECIPIENTS.indexOf(b.role));

  const [to, setTo] = useState(people[0]?.id ?? '');
  const [channel, setChannel] = useState<MessageChannel>('whatsapp');
  const [quantities, setQuantities] = useState<Record<string, string>>(() =>
    Object.fromEntries(items.map((i) => [i.product.id, String(i.suggested || i.minimum)])),
  );
  const [written, setWritten] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const lines = items.map((i) => ({
    productId: i.product.id,
    name: i.product.name,
    unit: i.product.unit,
    onHand: i.onHand,
    quantity: parseQuantity(quantities[i.product.id] ?? '') ?? 0,
  }));
  const message = written ?? restockMessage(store, lines);
  const bad = lines.some((l) => l.quantity === 0) || !message.trim();
  const person = people.find((p) => p.id === to);

  function send() {
    setSubmitted(true);
    if (bad || !person) return focusFirstError(formId);
    addIntimation({
      id: nextIntimationId(all),
      storeId: store.id,
      at: `${baseline.today}T${baseline.now}`,
      sentBy: user?.name ?? '',
      sentTo: person.name,
      channel,
      items: lines.map(({ productId, name, onHand, quantity }) => ({
        productId,
        name,
        onHand,
        quantity,
      })),
      message: message.trim(),
    });
    openMessage(channel, message.trim(), {
      email: person.email,
      subject: `Restock request: ${store.name}`,
    });
    toast({
      title: `Intimation for ${person.name} is ready`,
      description: `Press send in ${CHANNEL_LABELS[channel]}.`,
    });
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      maxWidth={560}
      title="Send intimation"
      description={`${store.name} asks for stock.`}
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
      >
        <div className="grid grid-cols-2 gap-3 phone:grid-cols-1">
          <Field spacing="none" label="To">
            {(p) => (
              <Select
                {...p}
                value={to}
                onChange={(e) => setTo(e.target.value)}
                options={people.map((c) => ({
                  value: c.id,
                  label: `${c.name}, ${ROLE_LABELS[c.role]}`,
                }))}
              />
            )}
          </Field>
          <Field spacing="none" label="Send by">
            {(p) => (
              <Select
                {...p}
                value={channel}
                onChange={(e) => setChannel(e.target.value as MessageChannel)}
                options={(['whatsapp', 'email'] as const).map((c) => ({
                  value: c,
                  label: CHANNEL_LABELS[c],
                }))}
              />
            )}
          </Field>
        </div>
        <ul className="mt-4 max-h-[240px] overflow-y-auto pr-1 phone:max-h-none">
          {lines.map((l) => {
            const there = warehouse.get(l.productId);
            return (
              <li
                key={l.productId}
                className="flex items-center gap-3 border-b border-line-soft py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">{l.name}</p>
                  <p className="text-[11px] text-muted">
                    {formatNumber(l.onHand)} left
                    {there !== undefined && ` · ${formatNumber(there)} in the warehouses`}
                  </p>
                </div>
                <div className="w-[84px] shrink-0">
                  <Input
                    aria-label={`Units of ${l.name} to ask for`}
                    aria-invalid={(submitted && l.quantity === 0) || undefined}
                    inputMode="numeric"
                    autoComplete="off"
                    value={quantities[l.productId]}
                    onChange={(e) =>
                      setQuantities((q) => ({ ...q, [l.productId]: e.target.value }))
                    }
                  />
                </div>
              </li>
            );
          })}
        </ul>
        {submitted && lines.some((l) => l.quantity === 0) && (
          <p className="reveal mt-2 text-[11px] text-status-red">
            Enter a whole number above 0 for every product.
          </p>
        )}
        <Field spacing="none" label="Message" className="mt-4">
          {(p) => (
            <Textarea
              {...p}
              rows={5}
              value={message}
              onChange={(e) => setWritten(e.target.value)}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}
