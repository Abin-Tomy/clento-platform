'use client';

import { useId, useState } from 'react';
import { CaretDown, Plus } from '@phosphor-icons/react/ssr';
import { FormSection } from '@/components/form/FormSection';
import { focusFirstError } from '@/components/form/focusFirstError';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ModalPresence } from '@/components/ui/Presence';
import { Select } from '@/components/ui/Select';
import { StatCard } from '@/components/ui/StatCard';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import { questionsFor } from '@/lib/data/industryRules';
import { roomSummary } from '@/lib/data/propertyRules';
import { formatNumber } from '@/lib/format';
import { FOCUS_RING } from '@/lib/ui';
import type { Building, Floor, RoomState } from '@/types/customerApp';
import type { LiveCustomer } from './useCustomerPage';

const STATES: RoomState[] = ['clean', 'in-progress', 'due'];
const STATE_LABELS: Record<RoomState, string> = {
  clean: 'Cleaned today',
  'in-progress': 'Being cleaned',
  due: 'Still to clean',
};
const STATE_TILE: Record<RoomState, string> = {
  clean: 'bg-frost text-link',
  'in-progress': 'bg-sky text-black',
  due: 'border border-control-border text-ink',
};

const cleaned = (floors: Floor[]) =>
  floors.flatMap((f) => f.rooms).filter((r) => r.state === 'clean').length;
const roomCount = (floors: Floor[]) => floors.reduce((sum, f) => sum + f.rooms.length, 0);

/**
 * Buildings, their floors and every room on them, laid out from the sign-up answers, with where
 * today's cleaning stands. Rooms the answers do not cover can be added.
 */
export function PropertyTab({ live }: { live: LiveCustomer }) {
  const [adding, setAdding] = useState(false);
  const { buildings, tracked } = live;
  const floors = buildings.flatMap((b) => b.floors);
  const rooms = roomCount(floors);
  const clean = cleaned(floors);

  return (
    <div className="grid gap-[23px] phone:gap-3.5">
      <section
        aria-label="Property figures"
        className="grid grid-cols-2 gap-[23px] @min-[680px]/content:grid-cols-4 phone:gap-3.5"
      >
        <StatCard shape="kpi" label="Buildings" value={formatNumber(buildings.length)} />
        <StatCard
          shape="kpi"
          label="Floors"
          value={formatNumber(floors.filter((f) => f.name !== 'Outside').length)}
        />
        <StatCard shape="kpi" label="Rooms and areas" value={formatNumber(rooms)} />
        <StatCard
          shape="kpi"
          label="Cleaned today"
          value={tracked ? formatNumber(clean) : 'Not yet'}
          note={tracked ? `${formatNumber(rooms - clean)} to go` : undefined}
        />
      </section>

      {tracked && (
        <ul
          className="flex flex-wrap gap-x-4 gap-y-1.5 px-1 text-[11px] text-muted"
          aria-label="Legend"
        >
          {STATES.map((s) => (
            <li key={s} className="flex items-center gap-1.5">
              <span aria-hidden className={cn('size-3 rounded-[4px]', STATE_TILE[s])} />
              {STATE_LABELS[s]}
            </li>
          ))}
        </ul>
      )}

      {buildings.map((b, index) => (
        <FormSection
          key={b.id}
          title={b.name}
          description={b.address || undefined}
          action={
            index === 0 && (
              <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
                <Plus size={14} weight="bold" aria-hidden />
                Add room
              </Button>
            )
          }
        >
          <div className="-mt-1">
            {b.floors.map((f, i) => (
              <FloorRow key={f.id} floor={f} tracked={tracked} open={index === 0 && i === 0} />
            ))}
          </div>
        </FormSection>
      ))}

      <ModalPresence open={adding}>
        {adding && <AddRoomDialog live={live} onClose={() => setAdding(false)} />}
      </ModalPresence>
    </div>
  );
}

function FloorRow({ floor, tracked, open }: { floor: Floor; tracked: boolean; open: boolean }) {
  const done = cleaned([floor]);
  return (
    <details className="disclosure border-b border-line-soft last:border-b-0" open={open}>
      <summary
        className={cn(
          'flex min-h-[51px] cursor-pointer list-none items-center gap-2.5 rounded-[14px] py-2 [&::-webkit-details-marker]:hidden',
          FOCUS_RING,
        )}
      >
        <CaretDown size={14} weight="bold" aria-hidden className="disclosure-caret shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold">{floor.name}</span>
          <span className="block text-[11px] leading-4 text-muted">
            {floor.rooms.length === 0 ? 'No rooms given' : roomSummary(floor)}
          </span>
        </span>
        {tracked && floor.rooms.length > 0 && (
          <span className="shrink-0 text-[11px] text-muted tabular-nums">
            {formatNumber(done)} of {formatNumber(floor.rooms.length)} cleaned
          </span>
        )}
      </summary>
      {floor.rooms.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 pt-1 pb-4">
          {floor.rooms.map((r) => (
            <li
              key={r.id}
              className={cn(
                'flex h-8 items-center rounded-[10px] px-2.5 text-xs font-semibold tabular-nums',
                tracked ? STATE_TILE[r.state] : 'bg-chip text-chip-ink',
              )}
            >
              {r.name}
              <span className="sr-only">
                {r.name.startsWith(r.kind) ? '' : `, ${r.kind}`}
                {tracked && `: ${STATE_LABELS[r.state]}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}

function AddRoomDialog({ live, onClose }: { live: LiveCustomer; onClose: () => void }) {
  const formId = useId();
  const { toast } = useToast();
  const { changeCustomerApp } = useSession();
  const { buildings, customer, profile, change } = live;
  const kinds = [
    ...new Set(
      questionsFor(profile.industry).flatMap((q) => (q.room && !q.unit ? [q.room.name] : [])),
    ),
    'Other',
  ];
  const [buildingId, setBuildingId] = useState(buildings[0].id);
  const building: Building = buildings.find((b) => b.id === buildingId) ?? buildings[0];
  const [floorId, setFloorId] = useState(building.floors[0].id);
  const [kind, setKind] = useState(kinds[0]);
  const [name, setName] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const floor = building.floors.find((f) => f.id === floorId) ?? building.floors[0];
  const taken = floor.rooms.some((r) => r.name.toLowerCase() === name.trim().toLowerCase());
  const error = !name.trim()
    ? 'Enter a name or number.'
    : taken
      ? 'This floor has a room with that name.'
      : undefined;

  function save() {
    setSubmitted(true);
    if (error) {
      focusFirstError(formId);
      return;
    }
    changeCustomerApp(customer.id, {
      rooms: [
        {
          id: `${floor.id}-added-${change.rooms.length + 1}`,
          buildingId: building.id,
          floorId: floor.id,
          name: name.trim(),
          kind,
        },
      ],
    });
    toast({
      title: `${name.trim()} added`,
      description: `${building.name}, ${floor.name.toLowerCase()}.`,
    });
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      maxWidth={460}
      title="Add a room"
      description={`At ${customer.name}.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            Add room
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
        <Field spacing="none" label="Building">
          {(p) => (
            <Select
              {...p}
              value={building.id}
              onChange={(e) => {
                setBuildingId(e.target.value);
                setFloorId(`${e.target.value}-f0`);
              }}
              options={buildings.map((b) => ({ value: b.id, label: b.name }))}
            />
          )}
        </Field>
        <Field spacing="none" label="Floor">
          {(p) => (
            <Select
              {...p}
              value={floor.id}
              onChange={(e) => setFloorId(e.target.value)}
              options={building.floors.map((f) => ({ value: f.id, label: f.name }))}
            />
          )}
        </Field>
        <Field spacing="none" label="Kind">
          {(p) => (
            <Select
              {...p}
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              options={kinds.map((k) => ({ value: k, label: k }))}
            />
          )}
        </Field>
        <Field spacing="none" label="Name or number" error={submitted ? error : undefined}>
          {(p) => (
            <Input
              {...p}
              autoComplete="off"
              maxLength={30}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}
