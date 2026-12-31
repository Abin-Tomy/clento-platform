'use client';

import { useId, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Sparkle } from '@phosphor-icons/react/ssr';
import { focusFirstError } from '@/components/form/focusFirstError';
import { FormPage } from '@/components/form/FormPage';
import { FormSection } from '@/components/form/FormSection';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import type { PageMeta } from '@/config/pages';
import { cn } from '@/lib/cn';
import {
  CODE_MAX,
  DISCOUNT_TAGS,
  cleanCode,
  discountDates,
  discountErrors,
  mergeDiscounts,
  nextDiscountId,
  suggestCode,
} from '@/lib/data/discountRules';
import { MIN_ORDER_VALUE } from '@/lib/data/orderRules';
import { isIsoDate } from '@/lib/dates';
import { formatINR, formatNumber } from '@/lib/format';
import { FOCUS_RING } from '@/lib/ui';
import type { Discount, DiscountDraft } from '@/types/discount';

const draftOf = (d: Discount): DiscountDraft => ({
  name: d.name,
  tag: d.tag,
  percentage: String(d.percentage),
  code: d.code,
  category: d.category ?? '',
  minimumOrder: d.minimumOrder > 0 ? String(d.minimumOrder) : '',
  usageLimit: d.usageLimit === null ? '' : String(d.usageLimit),
  oncePerCustomer: d.oncePerCustomer,
  startsOn: d.startsOn,
  endsOn: d.endsOn ?? '',
});

/**
 * Create discount: name, tag, percentage and code, then what it applies to, its limits and its
 * dates. ?edit= changes one, ?from= starts from a copy of one. Saved for the session only.
 */
export function DiscountForm({
  meta,
  discounts: stored,
  categories,
  today,
}: {
  meta: PageMeta;
  discounts: Discount[];
  categories: string[];
  today: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const { changes, saveDiscount } = useSession();
  const formId = useId();
  const discounts = mergeDiscounts(stored, changes.discounts);
  const editing = discounts.find((d) => d.id === params.get('edit'));
  const source = discounts.find((d) => d.id === params.get('from'));

  const [draft, setDraft] = useState<DiscountDraft>(() =>
    editing
      ? draftOf(editing)
      : source
        ? { ...draftOf(source), name: `${source.name} copy`, code: '', startsOn: today, endsOn: '' }
        : {
            name: '',
            tag: '',
            percentage: '',
            code: '',
            category: '',
            minimumOrder: String(MIN_ORDER_VALUE),
            usageLimit: '',
            oncePerCustomer: false,
            startsOn: today,
            endsOn: '',
          },
  );
  const [submitted, setSubmitted] = useState(false);
  const others = discounts.filter((d) => d.id !== editing?.id);
  const found = discountErrors(draft, others);
  const errors = submitted ? found : {};

  const patch = (change: Partial<DiscountDraft>) => setDraft((d) => ({ ...d, ...change }));
  const percentage = /^\d{1,3}$/.test(draft.percentage) ? Number(draft.percentage) : null;
  const minimum = Number(draft.minimumOrder) || 0;

  function save() {
    setSubmitted(true);
    if (Object.keys(found).length > 0 || percentage === null) {
      toast({
        title: 'Check the discount',
        description: 'Some fields need attention.',
        variant: 'error',
      });
      return focusFirstError(formId);
    }
    const id = editing?.id ?? nextDiscountId(discounts);
    const code = cleanCode(draft.code);
    saveDiscount({
      id,
      name: draft.name.trim(),
      tag: draft.tag.trim(),
      percentage,
      code,
      category: draft.category || null,
      minimumOrder: minimum,
      usageLimit: draft.usageLimit.trim() ? Number(draft.usageLimit) : null,
      used: editing?.used ?? 0,
      oncePerCustomer: draft.oncePerCustomer,
      startsOn: draft.startsOn,
      endsOn: draft.endsOn || null,
      enabled: editing?.enabled ?? true,
    });
    toast({ title: editing ? `${code} saved` : `${code} created` });
    router.push(`/discounts?d=${id}`);
  }

  return (
    <FormPage
      meta={
        editing
          ? { ...meta, title: `Edit ${editing.code}`, subtitle: 'Changes last for this session' }
          : meta
      }
      formId={formId}
      cancelHref={editing ? `/discounts?d=${editing.id}` : '/discounts'}
      submitLabel={editing ? 'Save discount' : 'Create discount'}
      onSubmit={save}
    >
      <div className="grid items-start gap-[23px] @min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,376px)] phone:gap-3.5">
        <div className="flex min-w-0 flex-col gap-[23px] phone:gap-3.5">
          <FormSection title="Discount">
            <div className="grid grid-cols-2 gap-3 @max-[480px]:grid-cols-1">
              <Field spacing="none" label="Name" error={errors.name}>
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    autoComplete="off"
                    placeholder="New Year clean start"
                    value={draft.name}
                    onChange={(e) => patch({ name: e.target.value })}
                  />
                )}
              </Field>
              <Field spacing="none" label="Percentage off" error={errors.percentage}>
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="10"
                    suffix={<span className="text-muted">%</span>}
                    value={draft.percentage}
                    onChange={(e) => patch({ percentage: e.target.value.trim() })}
                  />
                )}
              </Field>
              <div className="col-span-2 @max-[480px]:col-span-1">
                <Field spacing="none" label="Tag" error={errors.tag}>
                  {(p) => (
                    <Input
                      {...p}
                      tone="card"
                      autoComplete="off"
                      placeholder="Festival"
                      value={draft.tag}
                      onChange={(e) => patch({ tag: e.target.value })}
                    />
                  )}
                </Field>
                <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Common tags">
                  {DISCOUNT_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={draft.tag === tag}
                      onClick={() => patch({ tag })}
                      className={cn(
                        'h-7 rounded-full px-3 text-[12px] font-semibold touch:h-10',
                        draft.tag === tag ? 'bg-ink text-on-ink' : 'bg-mist hover:bg-mist-strong',
                        FOCUS_RING,
                      )}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-span-2 flex items-start gap-2.5 @max-[480px]:col-span-1">
                <Field
                  spacing="none"
                  label="Code"
                  hint="What customers type. Letters, numbers and dashes."
                  error={errors.code}
                  className="flex-1"
                >
                  {(p) => (
                    <Input
                      {...p}
                      tone="card"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      maxLength={CODE_MAX}
                      placeholder="NEWYEAR10"
                      value={draft.code}
                      onChange={(e) => patch({ code: cleanCode(e.target.value) })}
                    />
                  )}
                </Field>
                <Button
                  variant="secondary"
                  icon={Sparkle}
                  className="mt-[22px]"
                  onClick={() =>
                    patch({
                      code: suggestCode(
                        draft.name,
                        percentage,
                        others.map((d) => d.code),
                      ),
                    })
                  }
                >
                  Generate
                </Button>
              </div>
            </div>
          </FormSection>

          <FormSection title="Conditions">
            <div className="grid grid-cols-2 gap-3 @max-[480px]:grid-cols-1">
              <Field spacing="none" label="Applies to">
                {(p) => (
                  <Select
                    {...p}
                    tone="card"
                    value={draft.category}
                    onChange={(e) => patch({ category: e.target.value })}
                    options={[
                      { value: '', label: 'The whole order' },
                      ...categories.map((c) => ({ value: c, label: `${c} only` })),
                    ]}
                  />
                )}
              </Field>
              <Field
                spacing="none"
                label="Minimum order"
                error={errors.minimumOrder}
                hint={`No order is below ${formatINR(MIN_ORDER_VALUE)}.`}
              >
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    prefix="₹"
                    inputMode="numeric"
                    autoComplete="off"
                    value={draft.minimumOrder}
                    onChange={(e) => patch({ minimumOrder: e.target.value.trim() })}
                  />
                )}
              </Field>
              <Field spacing="none" label="Starts on" error={errors.startsOn}>
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    type="date"
                    value={draft.startsOn}
                    onChange={(e) => patch({ startsOn: e.target.value })}
                  />
                )}
              </Field>
              <Field
                spacing="none"
                label="Ends on"
                error={errors.endsOn}
                hint="Leave empty to run it until you switch it off."
              >
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    type="date"
                    value={draft.endsOn}
                    onChange={(e) => patch({ endsOn: e.target.value })}
                  />
                )}
              </Field>
              <Field
                spacing="none"
                label="Total uses"
                error={errors.usageLimit}
                hint="Leave empty for no limit."
              >
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="No limit"
                    value={draft.usageLimit}
                    onChange={(e) => patch({ usageLimit: e.target.value })}
                  />
                )}
              </Field>
            </div>
            <div className="mt-4">
              <Checkbox
                label="One use per customer"
                checked={draft.oncePerCustomer}
                onChange={(e) => patch({ oncePerCustomer: e.currentTarget.checked })}
              />
            </div>
          </FormSection>
        </div>

        <FormSection title="Summary">
          <div className="rounded-[24px] border border-dashed border-sky bg-frost-soft px-4 py-4">
            <p className="text-[22px] leading-7 font-bold tracking-[0.03em] [overflow-wrap:anywhere]">
              {cleanCode(draft.code) || 'YOURCODE'}
            </p>
            <p className="mt-0.5 text-[13px] text-muted">{draft.name.trim() || 'Discount name'}</p>
          </div>
          <ul className="mt-4 list-disc space-y-1.5 pl-4 text-[13px] leading-[19px] marker:text-link">
            <li>
              {percentage ?? 0}% off {draft.category || 'the whole order'}
            </li>
            <li>{minimum > 0 ? `Orders of ${formatINR(minimum)} or more` : 'Any order value'}</li>
            <li>
              {isIsoDate(draft.startsOn)
                ? discountDates({
                    startsOn: draft.startsOn,
                    endsOn: isIsoDate(draft.endsOn) ? draft.endsOn : null,
                  })
                : 'No start date yet'}
            </li>
            <li>
              {Number(draft.usageLimit) > 0
                ? `${formatNumber(Number(draft.usageLimit))} uses in all`
                : 'No limit on uses'}
              {draft.oncePerCustomer ? ', once per customer' : ''}
            </li>
          </ul>
        </FormSection>
      </div>
    </FormPage>
  );
}
