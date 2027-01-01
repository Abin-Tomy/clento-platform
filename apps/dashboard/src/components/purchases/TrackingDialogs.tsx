'use client';

import { useId, useState } from 'react';
import { focusFirstError } from '@/components/form/focusFirstError';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { isIsoDate } from '@/lib/dates';
import type { PurchaseOrder, TrackingEvent, Transit } from '@/types/vendor';

/** Who carries the goods and brings them, the number to track them by and when they arrive. */
export function TransitDialog({
  order,
  onClose,
  onSave,
}: {
  order: PurchaseOrder;
  onClose: () => void;
  onSave: (transit: Transit, expectedOn: string) => void;
}) {
  const formId = useId();
  const [transit, setTransit] = useState<Transit>(
    order.transit ?? { carrier: '', trackingNo: '', driver: '', vehicle: '', phone: '' },
  );
  const [expectedOn, setExpectedOn] = useState(order.expectedOn);
  const [submitted, setSubmitted] = useState(false);

  const errors = {
    carrier: transit.carrier.trim() ? undefined : 'Enter who carries the goods.',
    trackingNo: transit.trackingNo.trim() ? undefined : 'Enter the tracking or LR number.',
    expectedOn: !isIsoDate(expectedOn)
      ? 'Enter the date as YYYY-MM-DD.'
      : expectedOn < order.orderedOn
        ? 'This is before the order was placed.'
        : undefined,
  };
  const shown: Partial<typeof errors> = submitted ? errors : {};
  const set = (key: keyof Transit) => (e: { target: { value: string } }) =>
    setTransit((t) => ({ ...t, [key]: e.target.value }));

  return (
    <Modal
      open
      onClose={onClose}
      title="Transit details"
      description={`${order.id}: from the vendor's dispatch message or the carrier's receipt.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            Save
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        className="grid grid-cols-2 gap-3 phone:grid-cols-1"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (Object.values(errors).some(Boolean)) return focusFirstError(formId);
          onSave(
            {
              carrier: transit.carrier.trim(),
              trackingNo: transit.trackingNo.trim(),
              driver: transit.driver.trim(),
              vehicle: transit.vehicle.trim(),
              phone: transit.phone.trim(),
            },
            expectedOn,
          );
        }}
      >
        <Field spacing="none" label="Carrier" error={shown.carrier}>
          {(p) => (
            <Input {...p} autoComplete="off" value={transit.carrier} onChange={set('carrier')} />
          )}
        </Field>
        <Field spacing="none" label="Tracking or LR number" error={shown.trackingNo}>
          {(p) => (
            <Input
              {...p}
              autoComplete="off"
              value={transit.trackingNo}
              onChange={set('trackingNo')}
            />
          )}
        </Field>
        <Field spacing="none" label="Delivery person">
          {(p) => (
            <Input
              {...p}
              autoComplete="off"
              placeholder="Who brings it"
              value={transit.driver}
              onChange={set('driver')}
            />
          )}
        </Field>
        <Field spacing="none" label="Delivery person’s phone">
          {(p) => (
            <Input
              {...p}
              type="tel"
              autoComplete="off"
              value={transit.phone}
              onChange={set('phone')}
            />
          )}
        </Field>
        <Field spacing="none" label="Vehicle number">
          {(p) => (
            <Input
              {...p}
              autoComplete="off"
              placeholder="TS 08 UB 1234"
              value={transit.vehicle}
              onChange={set('vehicle')}
            />
          )}
        </Field>
        <Field spacing="none" label="Expected on" error={shown.expectedOn}>
          {(p) => (
            <Input
              {...p}
              type="date"
              value={expectedOn}
              onChange={(e) => setExpectedOn(e.target.value)}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}

/** One line for the tracking: what happened, and where. */
export function UpdateDialog({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (event: Omit<TrackingEvent, 'at'>) => void;
}) {
  const formId = useId();
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState('');
  const [submitted, setSubmitted] = useState(false);
  return (
    <Modal
      open
      onClose={onClose}
      title="Add tracking update"
      description="From a call with the driver or the carrier's website. It is timed now."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            Add update
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          if (!title.trim()) return focusFirstError(formId);
          onSave({ title: title.trim(), place: place.trim() || undefined });
        }}
      >
        <Field
          spacing="none"
          label="What happened"
          error={submitted && !title.trim() ? 'Say what happened.' : undefined}
        >
          {(p) => (
            <Input
              {...p}
              autoComplete="off"
              placeholder="Reached the city hub"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          )}
        </Field>
        <Field spacing="none" label="Where">
          {(p) => (
            <Input
              {...p}
              autoComplete="off"
              placeholder="Optional"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}
