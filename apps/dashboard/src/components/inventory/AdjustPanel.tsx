'use client';

import { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { TextLink } from '@/components/detail/parts';
import { FormSection } from '@/components/form/FormSection';
import { useSession } from '@/components/session/SessionProvider';
import { Avatar, initialsOf } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import { ADJUST_REASONS, parseChange, stockAt } from '@/lib/data/rules';
import { formatDate, formatNumber } from '@/lib/format';
import type { AdjustReason, StockLine, StockLocation } from '@/types/inventory';
import type { AdjustTarget } from './InventoryView';

export interface AdjustPanelHandle {
  /** Moves focus to the Change field (Adjust on a row, Receive stock). */
  focusChange: () => void;
}

interface Errors {
  reason?: string;
  change?: string;
}

/** Saving is simulated for this long, so the button's loading state shows. */
const MOCK_SAVE_MS = 200;
/** Stock for a store leaves by answering its request, not by hand. */
const REASONS = (Object.keys(ADJUST_REASONS) as AdjustReason[]).filter((r) => r !== 'store');

/**
 * Adjust stock (11-inventory). Change is a signed whole number of units added to on-hand stock
 * at the chosen location; New available = available + change. Saved in memory only.
 */
export function AdjustPanel({
  ref,
  lines,
  locations,
  target,
  incoming,
  onSaved,
}: {
  ref: Ref<AdjustPanelHandle>;
  lines: StockLine[];
  locations: StockLocation[];
  target: AdjustTarget | null;
  /** Units of a product still to come from its vendor, and the order bringing them first. */
  incoming: (productId: string) => { units: number; orderId: string; expectedOn: string } | null;
  /** After a saved adjustment: closes the panel's sheet on phones. */
  onSaved: () => void;
}) {
  const { adjustStock } = useSession();
  const { toast } = useToast();
  const [reason, setReason] = useState<AdjustReason | ''>('');
  const [change, setChange] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const changeRef = useRef<HTMLInputElement>(null);
  const reasonRef = useRef<HTMLButtonElement>(null);

  useImperativeHandle(ref, () => ({
    focusChange: () =>
      requestAnimationFrame(() => {
        changeRef.current?.focus();
        changeRef.current?.scrollIntoView({ block: 'nearest' });
      }),
  }));

  // A new product or location starts a fresh change.
  const key = target ? `${target.productId}@${target.location}` : '';
  const [shownKey, setShownKey] = useState(key);
  if (key !== shownKey) {
    setShownKey(key);
    setChange('');
    setSubmitted(false);
  }

  const line = target ? lines.find((l) => l.productId === target.productId) : undefined;
  if (!target || !line) {
    return (
      <FormSection title="Adjust stock">
        <p className="text-[13px] text-muted">Choose Adjust on a row to change its stock.</p>
      </FormSection>
    );
  }

  const coming = incoming(line.productId);
  const location = locations.find((l) => l.id === target.location);
  const current = stockAt(line, target.location).available;
  const delta = parseChange(change);
  const next = delta === null ? null : current + delta;

  function check(): Errors {
    const errors: Errors = {};
    if (!reason) errors.reason = 'Choose a reason.';
    if (delta === null) errors.change = 'Enter a whole number of units, like +10 or -3.';
    else if (delta === 0) errors.change = 'Enter a change other than 0.';
    else if (next !== null && next < 0)
      errors.change = `Available cannot go below 0. The most you can remove here is ${formatNumber(current)}.`;
    return errors;
  }
  const errors = submitted ? check() : {};

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving || !target) return;
    setSubmitted(true);
    const found = check();
    if (found.reason || found.change || delta === null) {
      (found.reason ? reasonRef : changeRef).current?.focus();
      return;
    }
    // TODO(api): send the adjustment to the inventory API, which logs who made it and when.
    // In memory until then: a reload restores the mock stock.
    const adjustment = {
      productId: target.productId,
      location: target.location,
      change: delta,
      reason: reason as AdjustReason,
    };
    setSaving(true);
    window.setTimeout(() => {
      adjustStock(adjustment);
      setSaving(false);
      setChange('');
      setSubmitted(false);
      onSaved();
      toast({ title: 'Stock adjusted' });
    }, MOCK_SAVE_MS);
  }

  return (
    <FormSection title="Adjust stock" className="min-w-0">
      <div className="mt-[3px] flex items-center gap-3">
        <Avatar
          name={line.name}
          initials={initialsOf(line.name)}
          size={40}
          tone="white"
          aria-hidden
        />
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold">{line.name}</p>
          <p className="text-[11px] text-muted">{location?.short ?? target.location}</p>
        </div>
      </div>
      {coming && (
        <p className="mt-[13px] rounded-[18px] bg-mist px-3.5 py-2.5 text-[11px] leading-4">
          {`${formatNumber(coming.units)} on the way, expected ${formatDate(coming.expectedOn, 'day')}. `}
          <TextLink href={`/inventory?view=incoming&o=${coming.orderId}`}>Track</TextLink>
        </p>
      )}
      <form noValidate onSubmit={save} className="mt-[13px] flex flex-col gap-3">
        <Field spacing="none" label="Reason" error={errors.reason}>
          {(p) => (
            <Select
              {...p}
              ref={reasonRef}
              tone="card"
              value={reason}
              onChange={(e) => setReason(e.target.value as AdjustReason | '')}
            >
              <option value="">Select reason</option>
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {ADJUST_REASONS[r]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="grid grid-cols-2 items-start gap-x-[13px]">
          <Field spacing="none" label="Change" error={errors.change}>
            {(p) => (
              <Input
                {...p}
                ref={changeRef}
                tone="card"
                inputMode="numeric"
                autoComplete="off"
                placeholder="+10 or -3"
                value={change}
                onChange={(e) => setChange(e.target.value)}
              />
            )}
          </Field>
          {/* Read only: worked out from the change. */}
          <div className="flex flex-col gap-1.5">
            <span id="adjust-next-label" className="text-xs font-semibold text-ink">
              New available
            </span>
            <output
              aria-labelledby="adjust-next-label"
              aria-live="polite"
              className={cn(
                'flex h-[38px] items-center rounded-full bg-surface px-3 text-[13px] font-semibold tabular-nums touch:h-11',
                next !== null && next < 0 && 'text-status-red',
              )}
            >
              {next === null ? (
                <span className="font-normal text-muted">Not set</span>
              ) : (
                formatNumber(next)
              )}
            </output>
          </div>
        </div>
        <div className="mt-px">
          <Button type="submit" loading={saving}>
            Save adjustment
          </Button>
        </div>
      </form>
      {/* No change log is shown yet, so the note only says what is true: nothing is persisted. */}
      <p className="mt-[13px] text-[11px] text-muted">Saved for this session only.</p>
    </FormSection>
  );
}
