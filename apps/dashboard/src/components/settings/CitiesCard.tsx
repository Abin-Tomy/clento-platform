'use client';

import { useRef, useState, type FormEvent } from 'react';
import { MapPin } from '@phosphor-icons/react/ssr';
import { useAccount } from '@/components/session/AccountProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ModalPresence } from '@/components/ui/Presence';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import { addCity } from '@/lib/data/actions/settings';
import { FOCUS_RING } from '@/lib/ui';
import type { City, CityStatus } from '@/types/team';

/**
 * Cities (18). compact: the card beside Team members. large: the Cities tab, same list with
 * taller rows and a line of context. The session's current city (topbar city menu) is marked.
 */
export function CitiesCard({
  cities,
  size = 'compact',
  onAdd,
}: {
  cities: City[];
  size?: 'compact' | 'large';
  /** A city was added (POST /v1/admin/cities, or a mock answer). */
  onAdd: (city: City) => void;
}) {
  const large = size === 'large';
  const { cityId } = useAccount();
  const [adding, setAdding] = useState(false);
  return (
    <Card as="section" aria-labelledby={`cities-title-${size}`} className="min-w-0">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 id={`cities-title-${size}`} className="text-[15px] leading-tight font-bold">
            Cities
          </h2>
          {large && (
            <p className="mt-[3px] text-[11px] text-muted">
              Where Clento runs, and the cities planned next
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className={cn(
            'touch-area shrink-0 rounded-full text-xs font-semibold text-ink hover:underline',
            FOCUS_RING,
          )}
        >
          Add city
        </button>
      </div>
      <ul className={cn(large ? 'mt-[13px]' : 'mt-[18px] grid gap-4')}>
        {cities.map((c) => (
          <li
            key={c.id}
            className={cn(
              'flex items-center gap-2.5',
              large && 'h-[61px] border-b border-line-soft pl-2.5 last:border-b-0',
            )}
          >
            <MapPin size={18} weight="duotone" aria-hidden className="shrink-0" />
            <span className="min-w-0 flex-1 truncate text-[13px] font-bold">{c.name}</span>
            {(cityId === c.id || (cityId === 'all' && c.status === 'live')) && (
              <span className="text-[11px] font-semibold text-muted">Current</span>
            )}
            {c.status === 'live' ? (
              <Chip dot variant="accent">
                Live
              </Chip>
            ) : (
              <Chip dot variant="neutral">
                Planned
              </Chip>
            )}
          </li>
        ))}
      </ul>
      <ModalPresence open={adding}>
        <AddCityDialog
          cities={cities}
          onClose={() => setAdding(false)}
          onAdded={(city) => {
            onAdd(city);
            setAdding(false);
          }}
        />
      </ModalPresence>
    </Card>
  );
}

/** "Navi Mumbai" -> "navi-mumbai": the short unique name for seeds and logs. */
const codeFor = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z]+/g, '-')
    .replace(/^-+|-+$/g, '');

const NAME_MAX = 80;

function AddCityDialog({
  cities,
  onClose,
  onAdded,
}: {
  cities: City[];
  onClose: () => void;
  onAdded: (city: City) => void;
}) {
  const { toast } = useToast();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [status, setStatus] = useState<CityStatus>('planned');
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    const clean = name.trim();
    const code = codeFor(clean);
    const found = !clean
      ? 'Enter the city name.'
      : clean.length > NAME_MAX
        ? 'Use a shorter name.'
        : !code
          ? 'Use letters in the name.'
          : cities.some((c) => c.name.toLowerCase() === clean.toLowerCase())
            ? `${clean} is already in the list.`
            : undefined;
    setError(found);
    if (found) return nameRef.current?.focus();
    setSaving(true);
    const result = await addCity({ code, name: clean, status });
    setSaving(false);
    if (!result.ok) {
      setError(result.fields?.name ?? result.fields?.code ?? result.error);
      return nameRef.current?.focus();
    }
    toast({
      title: 'City added',
      description:
        result.value.status === 'live'
          ? `${result.value.name} is live.`
          : `${result.value.name} is planned.`,
    });
    onAdded(result.value);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Add city"
      description="A planned city shows here only. Make it live when Clento starts working there."
      maxWidth={420}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="add-city-form" loading={saving}>
            Add city
          </Button>
        </>
      }
    >
      <form id="add-city-form" noValidate onSubmit={submit}>
        <Field label="City" error={error}>
          {(p) => (
            <Input
              {...p}
              ref={nameRef}
              autoComplete="off"
              maxLength={NAME_MAX}
              placeholder="Bengaluru"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(undefined);
              }}
            />
          )}
        </Field>
        <Field label="Status" spacing="none">
          {(p) => (
            <Select
              {...p}
              value={status}
              onChange={(e) => setStatus(e.target.value === 'live' ? 'live' : 'planned')}
            >
              <option value="planned">Planned</option>
              <option value="live">Live</option>
            </Select>
          )}
        </Field>
      </form>
    </Modal>
  );
}
