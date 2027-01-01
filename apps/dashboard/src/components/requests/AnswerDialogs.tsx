'use client';

import { useId, useState } from 'react';
import { focusFirstError } from '@/components/form/focusFirstError';
import { useAccount } from '@/components/session/AccountProvider';
import {
  useDrivers,
  useLiveAvailability,
  useLiveStock,
  useSession,
} from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { sendable, takeUnits } from '@/lib/data/requestRules';
import { formatNumber } from '@/lib/format';
import type { StockRequest } from '@/types/request';

/** Units to send: a whole number, 0 to leave the product out. null: not one. */
const parseUnits = (text: string) => (/^\d{1,6}$/.test(text.trim()) ? Number(text.trim()) : null);

/** Who answers, and when. */
function useAnswer() {
  const { user } = useAccount();
  const { baseline } = useSession();
  return {
    answeredAt: `${baseline.today}T${baseline.now}`,
    answeredBy: user?.name ?? '',
  };
}

/**
 * Send stock to a store: how many of each (up to what the warehouses have) and who takes it
 * there. The units leave Inventory at once; the store puts them on its shelves with Add stock.
 */
export function SendStockDialog({
  request: r,
  onClose,
}: {
  request: StockRequest;
  onClose: () => void;
}) {
  const formId = useId();
  const answer = useAnswer();
  const { saveRequest } = useSession();
  const stock = useLiveStock();
  const availability = useLiveAvailability();
  const drivers = useDrivers();
  const { toast } = useToast();
  const thereOf = (id: string) => Math.max(0, availability.get(id)?.available ?? 0);

  const [quantities, setQuantities] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      r.lines.map((l) => [l.productId, String(sendable(l, thereOf(l.productId)))]),
    ),
  );
  const [driverId, setDriverId] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const lines = r.lines.map((l) => {
    const units = parseUnits(quantities[l.productId] ?? '');
    const there = thereOf(l.productId);
    return {
      ...l,
      there,
      units,
      error:
        units === null
          ? 'Enter a whole number.'
          : units > there
            ? `Only ${formatNumber(there)} available.`
            : undefined,
    };
  });
  const total = lines.reduce((sum, l) => sum + (l.units ?? 0), 0);
  const empty = total === 0 && lines.every((l) => !l.error);
  const driver = drivers.find((d) => d.id === driverId);

  function send() {
    setSubmitted(true);
    if (!driver || empty || lines.some((l) => l.error)) return focusFirstError(formId);
    const byId = new Map(stock.map((l) => [l.productId, l]));
    saveRequest(
      {
        ...r,
        ...answer,
        status: 'sent',
        lines: r.lines.map((l, i) => ({ ...l, sent: lines[i].units ?? 0 })),
        person: { name: driver.name, phone: driver.phone, vehicle: vehicle.trim() },
        deliveredAt: null,
      },
      lines.flatMap((l) => {
        const line = byId.get(l.productId);
        return line && l.units ? takeUnits(line, l.units) : [];
      }),
    );
    toast({
      title: `Stock sent to ${r.sourceName}`,
      description: `${formatNumber(total)} ${total === 1 ? 'unit' : 'units'} with ${driver.name}.`,
    });
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      maxWidth={520}
      title="Send stock"
      description={`${r.id}: ${r.askedBy} asked for ${r.sourceName}.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            Send stock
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
        <ul>
          {lines.map((l) => (
            <li
              key={l.productId}
              className="flex items-start gap-3 border-b border-line-soft py-2.5 first:pt-0"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold">{l.name}</p>
                <p className="text-[11px] text-muted">
                  {formatNumber(l.quantity)} asked for · {formatNumber(l.there)} in the warehouses
                </p>
              </div>
              <Field
                spacing="none"
                label={`Units of ${l.name} to send`}
                hideLabel
                error={submitted ? l.error : undefined}
                className="w-[104px] shrink-0"
              >
                {(p) => (
                  <Input
                    {...p}
                    inputMode="numeric"
                    autoComplete="off"
                    disabled={l.there === 0}
                    value={quantities[l.productId]}
                    onChange={(e) =>
                      setQuantities((q) => ({ ...q, [l.productId]: e.target.value }))
                    }
                  />
                )}
              </Field>
            </li>
          ))}
        </ul>
        {submitted && empty && (
          <p role="alert" className="reveal mt-2 text-[11px] text-status-red">
            Send at least one unit, or decline the request.
          </p>
        )}
        <div className="mt-4 grid grid-cols-2 gap-3 phone:grid-cols-1">
          <Field
            spacing="none"
            label="Delivery person"
            error={submitted && !driver ? 'Choose who takes it there.' : undefined}
            hint={driver?.phone}
          >
            {(p) => (
              <Select
                {...p}
                value={driverId}
                placeholder="Choose a driver"
                onChange={(e) => setDriverId(e.target.value)}
                options={drivers.map((d) => ({ value: d.id, label: d.name }))}
              />
            )}
          </Field>
          <Field spacing="none" label="Vehicle number">
            {(p) => (
              <Input
                {...p}
                autoComplete="off"
                placeholder="TS 08 UB 1234"
                value={vehicle}
                onChange={(e) => setVehicle(e.target.value)}
              />
            )}
          </Field>
        </div>
      </form>
    </Modal>
  );
}

/** Decline a request, with the reason they will read. */
export function DeclineDialog({
  request: r,
  onClose,
}: {
  request: StockRequest;
  onClose: () => void;
}) {
  const formId = useId();
  const answer = useAnswer();
  const { saveRequest } = useSession();
  const { toast } = useToast();
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);

  return (
    <Modal
      open
      onClose={onClose}
      maxWidth={460}
      title={`Decline ${r.id}?`}
      description={`Nothing is sent to ${r.sourceName}.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Keep it
          </Button>
          <Button type="submit" form={formId}>
            Decline
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (!reason.trim()) return focusFirstError(formId);
          saveRequest({
            ...r,
            ...answer,
            status: 'declined',
            reason: reason.trim(),
            lines: r.lines.map((l) => ({ ...l, sent: 0 })),
          });
          toast({ title: `${r.id} declined` });
          onClose();
        }}
      >
        <Field
          spacing="none"
          label="Reason"
          hint={`${r.askedBy} sees this.`}
          error={submitted && !reason.trim() ? 'Say why it is declined.' : undefined}
        >
          {(p) => (
            <Textarea {...p} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
          )}
        </Field>
      </form>
    </Modal>
  );
}
