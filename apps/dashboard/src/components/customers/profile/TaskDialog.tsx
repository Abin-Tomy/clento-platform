'use client';

import { useId, useState } from 'react';
import { Facts } from '@/components/detail/parts';
import { focusFirstError } from '@/components/form/focusFirstError';
import { useSession } from '@/components/session/SessionProvider';
import { PhotoPair } from '@/components/staff/WorkPhotos';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { FREQUENCY_LABELS, TASK_STATUS_LABELS, taskStatus } from '@/lib/data/customerAppRules';
import { formatTime } from '@/lib/format';
import type { CleaningTask, TeamPerson } from '@/types/customerApp';
import { dueText } from './TasksTab';
import { TASK_CHIP } from './labels';
import type { LiveCustomer } from './useCustomerPage';

/** Work sent back or given to someone else is due again by the end of the day. */
const AGAIN_BY = '18:00';
const NOBODY = '';

export const personOptions = (team: TeamPerson[]) => [
  { value: NOBODY, label: 'Nobody yet' },
  ...team.map((p) => ({
    value: p.id,
    label: `${p.name} · ${p.role}${p.week.at(-1) === 'present' ? '' : ' (not in today)'}`,
  })),
];

/**
 * One task. Finished work shows its before and after pictures and is approved or sent back with a
 * reason; unfinished work can be given to someone else.
 */
export function TaskDialog({
  task: t,
  live,
  onClose,
}: {
  task: CleaningTask;
  live: LiveCustomer;
  onClose: () => void;
}) {
  const formId = useId();
  const { toast } = useToast();
  const { changeCustomerApp } = useSession();
  const { team, clock, customer } = live;
  const [assigneeId, setAssigneeId] = useState(t.assigneeId ?? NOBODY);
  const [sendingBack, setSendingBack] = useState(false);
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const status = taskStatus(t, clock);
  const person = team.find((p) => p.id === t.assigneeId);
  const nameOf = (id: string) => team.find((p) => p.id === id)?.name ?? 'Nobody yet';

  function change(next: Partial<CleaningTask>, title: string, description: string) {
    changeCustomerApp(customer.id, { tasks: { [t.id]: { ...t, ...next } } });
    toast({ title, description });
    onClose();
  }

  const approve = () => change({ review: 'approved' }, 'Work approved', t.title);

  function sendBack() {
    setSubmitted(true);
    if (!reason.trim()) {
      focusFirstError(formId);
      return;
    }
    change(
      {
        progress: 'pending',
        doneAt: null,
        scene: null,
        review: null,
        sentBack: reason.trim(),
        date: clock.today,
        due: AGAIN_BY,
        assigneeId: assigneeId || null,
      },
      'Sent back',
      `${nameOf(assigneeId)} does it again by ${formatTime(AGAIN_BY)}.`,
    );
  }

  const reassign = () =>
    change(
      {
        assigneeId: assigneeId || null,
        // An overdue task gets a new time, or it would stay overdue for the new person.
        ...(status === 'overdue'
          ? { date: clock.today, due: AGAIN_BY, progress: 'pending' as const }
          : {}),
      },
      assigneeId ? `Given to ${nameOf(assigneeId)}` : 'Nobody has it now',
      status === 'overdue' ? `Due today by ${formatTime(AGAIN_BY)}.` : t.title,
    );

  const assignField = (
    <Field spacing="none" label={sendingBack ? 'Who does it again' : 'Assigned to'}>
      {(p) => (
        <Select
          {...p}
          value={assigneeId}
          onChange={(e) => setAssigneeId(e.target.value)}
          options={personOptions(team)}
        />
      )}
    </Field>
  );

  return (
    <Modal
      open
      onClose={onClose}
      maxWidth={560}
      title={t.title}
      description={t.place}
      footer={
        sendingBack ? (
          <>
            <Button variant="secondary" onClick={() => setSendingBack(false)}>
              Back
            </Button>
            <Button type="submit" form={formId}>
              Send back
            </Button>
          </>
        ) : t.review === 'waiting' ? (
          <>
            <Button variant="secondary" onClick={() => setSendingBack(true)}>
              Reject
            </Button>
            <Button onClick={approve}>Approve</Button>
          </>
        ) : t.progress === 'completed' ? (
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={reassign} disabled={assigneeId === (t.assigneeId ?? NOBODY)}>
              Reassign
            </Button>
          </>
        )
      }
    >
      {sendingBack ? (
        <form
          id={formId}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            sendBack();
          }}
          className="grid gap-3"
        >
          <Field
            spacing="none"
            label="What is wrong"
            error={submitted && !reason.trim() ? 'Write what has to be done again.' : undefined}
          >
            {(p) => (
              <Textarea
                {...p}
                rows={3}
                autoFocus
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            )}
          </Field>
          {assignField}
        </form>
      ) : (
        <div className="grid gap-4">
          {t.scene && (
            <div>
              <PhotoPair shift={{ id: t.id, scene: t.scene }} />
              <p className="mt-1.5 text-[11px] text-muted">
                Sample photos. Staff will take them in their app.
              </p>
            </div>
          )}
          {t.sentBack && (
            <p className="rounded-[18px] bg-mist px-4 py-3 text-[13px]">
              <span className="font-semibold">Sent back: </span>
              {t.sentBack}
            </p>
          )}
          <Facts
            items={[
              {
                label: 'Status',
                value: (
                  <Chip dot variant={TASK_CHIP[status]}>
                    {TASK_STATUS_LABELS[status]}
                  </Chip>
                ),
              },
              { label: 'Repeats', value: FREQUENCY_LABELS[t.frequency] },
              { label: 'Due', value: dueText(t, clock) },
              ...(t.doneAt
                ? [
                    {
                      label: 'Finished',
                      value: `${formatTime(t.doneAt)}${t.doneAt > t.due ? ', late' : ''}`,
                    },
                    { label: 'Done by', value: person?.name },
                  ]
                : []),
              ...(t.review
                ? [{ label: 'Check', value: t.review === 'approved' ? 'Approved' : 'To check' }]
                : []),
            ]}
          />
          {t.progress !== 'completed' && assignField}
        </div>
      )}
    </Modal>
  );
}
