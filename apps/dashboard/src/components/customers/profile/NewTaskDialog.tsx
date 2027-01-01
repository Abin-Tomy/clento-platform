'use client';

import { useId, useState } from 'react';
import { focusFirstError } from '@/components/form/focusFirstError';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { FREQUENCIES, FREQUENCY_LABELS, nextTaskId } from '@/lib/data/customerAppRules';
import { formatTime } from '@/lib/format';
import { isIsoDate } from '@/lib/dates';
import type { TaskFrequency } from '@/types/customerApp';
import { personOptions } from './TaskDialog';
import type { LiveCustomer } from './useCustomerPage';

type Errors = Partial<Record<'title' | 'date' | 'due', string>>;

/** Adds a cleaning task: what, where, how often, by when and who. */
export function NewTaskDialog({ live, onClose }: { live: LiveCustomer; onClose: () => void }) {
  const formId = useId();
  const { toast } = useToast();
  const { changeCustomerApp } = useSession();
  const { buildings, team, clock, customer, tasks } = live;
  const places = buildings.flatMap((b) =>
    b.floors.map((f) => `${b.name}, ${f.name.toLowerCase()}`),
  );
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState(places[0]);
  const [frequency, setFrequency] = useState<TaskFrequency>('daily');
  const [date, setDate] = useState(clock.today);
  const [due, setDue] = useState('17:00');
  const [assigneeId, setAssigneeId] = useState('');
  const [submitted, setSubmitted] = useState(false);

  function validate(): Errors {
    const next: Errors = {};
    if (!title.trim()) next.title = 'Say what has to be done.';
    if (!isIsoDate(date)) next.date = 'Enter the date.';
    else if (date < clock.today) next.date = 'The date cannot be in the past.';
    if (!/^\d{2}:\d{2}$/.test(due)) next.due = 'Enter the time.';
    else if (date === clock.today && due <= clock.now) next.due = `${formatTime(due)} has passed.`;
    return next;
  }
  const errors = submitted ? validate() : {};

  function save() {
    setSubmitted(true);
    if (Object.keys(validate()).length > 0) {
      focusFirstError(formId);
      return;
    }
    const id = nextTaskId(customer.id, tasks);
    changeCustomerApp(customer.id, {
      tasks: {
        [id]: {
          id,
          title: title.trim(),
          place,
          frequency,
          date,
          due,
          progress: 'pending',
          doneAt: null,
          assigneeId: assigneeId || null,
          scene: null,
          review: null,
          sentBack: null,
        },
      },
    });
    toast({ title: 'Task added', description: title.trim() });
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      maxWidth={520}
      title="New cleaning task"
      description={`At ${customer.name}.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            Add task
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="grid grid-cols-2 items-start gap-3"
      >
        <Field spacing="none" label="Task" error={errors.title} className="col-span-2">
          {(p) => (
            <Input
              {...p}
              autoComplete="off"
              maxLength={80}
              placeholder="Mop the reception"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          )}
        </Field>
        <Field spacing="none" label="Where" className="col-span-2">
          {(p) => (
            <Select
              {...p}
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              options={places.map((x) => ({ value: x, label: x }))}
            />
          )}
        </Field>
        <Field spacing="none" label="First day" error={errors.date}>
          {(p) => (
            <Input
              {...p}
              type="date"
              min={clock.today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          )}
        </Field>
        <Field spacing="none" label="Done by" error={errors.due}>
          {(p) => <Input {...p} type="time" value={due} onChange={(e) => setDue(e.target.value)} />}
        </Field>
        <Field spacing="none" label="Repeats">
          {(p) => (
            <Select
              {...p}
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as TaskFrequency)}
              options={FREQUENCIES.map((f) => ({ value: f, label: FREQUENCY_LABELS[f] }))}
            />
          )}
        </Field>
        <Field spacing="none" label="Assigned to">
          {(p) => (
            <Select
              {...p}
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              options={personOptions(team)}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}
