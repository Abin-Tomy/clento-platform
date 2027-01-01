'use client';

import { useId, useState } from 'react';
import { focusFirstError } from '@/components/form/focusFirstError';
import { useAccount } from '@/components/session/AccountProvider';
import { useSession, useStockRequests } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { parseQuantity } from '@/lib/data/receiptRules';
import { nextRequestId } from '@/lib/data/requestRules';
import { formatNumber } from '@/lib/format';
import type { Store, StoreItem } from '@/types/store';

/**
 * A store manager asks the warehouse for stock. Quantities start at the suggested ones. The
 * request shows as Waiting here and in Inventory, where it is sent or declined.
 */
export function AskDialog({
  store,
  items,
  onClose,
}: {
  store: Store;
  items: StoreItem[];
  onClose: () => void;
}) {
  const formId = useId();
  const { user } = useAccount();
  const { baseline, saveRequest } = useSession();
  const requests = useStockRequests();
  const { toast } = useToast();
  const [quantities, setQuantities] = useState<Record<string, string>>(() =>
    Object.fromEntries(items.map((i) => [i.product.id, String(i.suggested || i.minimum)])),
  );
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const unitsOf = (i: StoreItem) => parseQuantity(quantities[i.product.id] ?? '');

  function ask() {
    setSubmitted(true);
    if (items.some((i) => unitsOf(i) === null)) return focusFirstError(formId);
    const id = nextRequestId(requests);
    saveRequest({
      id,
      from: 'store',
      sourceId: store.id,
      sourceName: store.name,
      at: `${baseline.today}T${baseline.now}`,
      askedBy: user?.name ?? '',
      note: note.trim(),
      status: 'waiting',
      lines: items.map((i) => ({
        productId: i.product.id,
        name: i.product.name,
        left: i.onHand,
        quantity: unitsOf(i) ?? 0,
        sent: null,
      })),
      answeredAt: null,
      answeredBy: null,
      reason: '',
      orderId: null,
      person: null,
      deliveredAt: null,
    });
    toast({ title: `${id} sent to the warehouse`, description: 'It is waiting for an answer.' });
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      maxWidth={520}
      title="Request stock"
      description={`For ${store.name}, from the warehouses.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            Send request
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          ask();
        }}
      >
        <ul className="max-h-[300px] overflow-y-auto pr-1 phone:max-h-none">
          {items.map((i) => (
            <li
              key={i.product.id}
              className="flex items-start gap-3 border-b border-line-soft py-2.5 first:pt-1"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold">{i.product.name}</p>
                <p className="text-[11px] text-muted">
                  {formatNumber(i.onHand)} left · minimum {formatNumber(i.minimum)}
                </p>
              </div>
              <Field
                spacing="none"
                label={`Units of ${i.product.name} to ask for`}
                hideLabel
                error={
                  submitted && unitsOf(i) === null ? 'Enter a whole number above 0.' : undefined
                }
                className="w-[104px] shrink-0"
              >
                {(p) => (
                  <Input
                    {...p}
                    inputMode="numeric"
                    autoComplete="off"
                    value={quantities[i.product.id]}
                    onChange={(e) =>
                      setQuantities((q) => ({ ...q, [i.product.id]: e.target.value }))
                    }
                  />
                )}
              </Field>
            </li>
          ))}
        </ul>
        <Field spacing="none" label="Note" className="mt-4">
          {(p) => (
            <Textarea
              {...p}
              rows={2}
              placeholder="Optional: why it is needed, or by when"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}
