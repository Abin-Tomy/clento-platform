'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus } from '@phosphor-icons/react/ssr';
import { FormSection } from '@/components/form/FormSection';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListSelect } from '@/components/list/ListSelect';
import { ListToolbar } from '@/components/list/ListToolbar';
import { PhotoGallery } from '@/components/staff/WorkPhotos';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { ModalPresence } from '@/components/ui/Presence';
import {
  FREQUENCIES,
  FREQUENCY_LABELS,
  TASK_STATUS_LABELS,
  TASK_TABS,
  TASK_TAB_LABELS,
  inTaskTab,
  taskStatus,
  type Clock,
} from '@/lib/data/customerAppRules';
import { formatDate, formatTime } from '@/lib/format';
import { parseEnum } from '@/lib/list';
import type { CleaningTask } from '@/types/customerApp';
import type { WorkScene } from '@/types/staff';
import { NewTaskDialog } from './NewTaskDialog';
import { TaskDialog } from './TaskDialog';
import { TASK_CHIP } from './labels';
import type { LiveCustomer } from './useCustomerPage';

const ANY = 'any';
/** Pairs of pictures below the list; the rest open from their task. */
const GALLERY = 6;

/** "Today, 9:30 am", "5 Dec, 4:00 pm". */
export const dueText = (t: CleaningTask, { today }: Clock) =>
  `${t.date === today ? 'Today' : formatDate(t.date, 'day')}, ${formatTime(t.due)}`;

/**
 * The customer's cleaning tasks: what repeats and how often, where each one stands, who does it,
 * and the pictures. A row opens the task, to check finished work or give it to someone else.
 */
export function TasksTab({ live }: { live: LiveCustomer }) {
  const params = useSearchParams();
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const { tasks, team, clock, customer } = live;
  const tab = parseEnum(params.get('status') ?? undefined, TASK_TABS) ?? 'all';
  const repeats = parseEnum(params.get('repeats') ?? undefined, FREQUENCIES);

  const own = tasks.filter((t) => !repeats || t.frequency === repeats);
  const rows = own.filter((t) => inTaskTab(t, tab, clock));
  const nameOf = new Map(team.map((p) => [p.id, p.name]));
  const photos = tasks
    .filter((t): t is CleaningTask & { scene: WorkScene } => t.scene !== null)
    .sort(
      (a, b) =>
        Number(b.review === 'waiting') - Number(a.review === 'waiting') ||
        b.date.localeCompare(a.date),
    );
  const open = tasks.find((t) => t.id === openId) ?? null;

  const columns: DataTableColumn<CleaningTask>[] = [
    {
      key: 'title',
      header: 'Task',
      render: (t) => (
        <span className="block">
          <span className="block font-semibold">{t.title}</span>
          <span className="block text-[11px] font-normal text-muted">{t.place}</span>
        </span>
      ),
    },
    {
      key: 'frequency',
      phone: 'plain',
      header: 'Repeats',
      width: '11%',
      render: (t) => FREQUENCY_LABELS[t.frequency],
    },
    {
      key: 'due',
      phone: 'plain',
      header: 'Due',
      width: '17%',
      render: (t) => <span className="whitespace-nowrap">{dueText(t, clock)}</span>,
    },
    {
      key: 'assignee',
      phone: 'plain',
      header: 'Assigned to',
      width: '18%',
      render: (t) =>
        t.assigneeId && nameOf.has(t.assigneeId) ? (
          nameOf.get(t.assigneeId)
        ) : (
          <span className="text-muted">Nobody yet</span>
        ),
    },
    {
      key: 'status',
      phone: 'aside',
      header: 'Status',
      width: '14%',
      render: (t) => {
        const status = taskStatus(t, clock);
        return (
          <Chip dot variant={TASK_CHIP[status]}>
            {TASK_STATUS_LABELS[status]}
          </Chip>
        );
      },
    },
    {
      key: 'review',
      phone: 'end',
      header: 'Check',
      width: '12%',
      render: (t) =>
        t.review === 'waiting' ? (
          <span className="font-semibold text-link">To check</span>
        ) : t.review === 'approved' ? (
          <span className="text-muted">Approved</span>
        ) : t.sentBack ? (
          <span className="text-status-amber">Sent back</span>
        ) : null,
    },
  ];

  return (
    <>
      <Card as="section" aria-label="Cleaning tasks" className="min-w-0">
        <ListToolbar
          start={
            <FilterTabs
              param="status"
              aria-label="Tasks by status"
              value={tab}
              defaultValue="all"
              items={TASK_TABS.map((t) => ({
                value: t,
                label: TASK_TAB_LABELS[t],
                count: own.filter((x) => inTaskTab(x, t, clock)).length,
              }))}
            />
          }
        >
          <ListSelect
            param="repeats"
            label="Repeats"
            surface="card"
            value={repeats ?? ANY}
            defaultValue={ANY}
            options={[
              { value: ANY, label: 'Any schedule' },
              ...FREQUENCIES.map((f) => ({ value: f, label: FREQUENCY_LABELS[f] })),
            ]}
          />
          <Button onClick={() => setAdding(true)}>
            <Plus size={16} weight="bold" aria-hidden />
            New task
          </Button>
        </ListToolbar>
        <DataTable
          className="mt-2"
          columns={columns}
          rows={rows}
          rowSize="airy"
          getRowId={(t) => t.id}
          onRowClick={(t) => setOpenId(t.id)}
          caption={`Cleaning tasks of ${customer.name}. Select a row to open the task.`}
          empty={
            <p className="py-8 text-center text-[13px] text-muted">
              {tasks.length === 0
                ? 'No tasks yet. They come from the customer app, or add one here.'
                : 'No tasks match.'}
            </p>
          }
        />
      </Card>

      {photos.length > 0 && (
        <FormSection
          className="mt-[23px] phone:mt-3.5"
          title="Before and after"
          description="Sample photos of finished tasks, the ones to check first. Staff will take them in the staff app."
        >
          <PhotoGallery
            items={photos.slice(0, GALLERY).map((t) => ({
              id: t.id,
              scene: t.scene,
              title: `${t.title}, ${t.place}`,
              detail: (
                <>
                  {formatDate(t.date)}
                  {t.assigneeId && nameOf.has(t.assigneeId) && ` · ${nameOf.get(t.assigneeId)}`}
                  {' · '}
                  {t.review === 'waiting' ? (
                    <span className="font-semibold text-link">To check</span>
                  ) : (
                    'Approved'
                  )}
                </>
              ),
              onOpen: () => setOpenId(t.id),
            }))}
          />
        </FormSection>
      )}

      <ModalPresence open={open !== null}>
        {open && (
          <TaskDialog key={open.id} task={open} live={live} onClose={() => setOpenId(null)} />
        )}
      </ModalPresence>
      <ModalPresence open={adding}>
        {adding && <NewTaskDialog live={live} onClose={() => setAdding(false)} />}
      </ModalPresence>
    </>
  );
}
