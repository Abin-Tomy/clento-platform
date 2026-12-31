'use client';

import { useId, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus, X } from '@phosphor-icons/react/ssr';
import { focusFirstError } from '@/components/form/focusFirstError';
import { FormPage } from '@/components/form/FormPage';
import { FormSection } from '@/components/form/FormSection';
import { useSession } from '@/components/session/SessionProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { useVendors } from '@/components/vendors/useVendors';
import type { PageMeta } from '@/config/pages';
import { cn } from '@/lib/cn';
import { nextPurchaseId, purchaseTotal, purchaseUnits } from '@/lib/data/purchaseRules';
import { parseQuantity } from '@/lib/data/receiptRules';
import { isIsoDate, shiftDays } from '@/lib/dates';
import { formatINR, formatNumber } from '@/lib/format';
import type { LocationId } from '@/types/inventory';
import type { VendorsData } from '@/types/vendor';

interface LineDraft {
  key: number;
  productId: string;
  quantity: string;
  cost: string;
}

interface LineErrors {
  product?: string;
  quantity?: string;
  cost?: string;
}

/** Rupees above zero, whole or with paise, or null. */
const parseCost = (text: string) =>
  /^\d+(\.\d{1,2})?$/.test(text.trim()) && Number(text) > 0 ? Number(text) : null;

/**
 * New purchase order: the vendor, when it should arrive, where, and a line per product at the
 * vendor's price. ?vendor= and ?product= start it. "Add low stock items" fills in what this
 * vendor supplies that is below its reorder level.
 */
export function PurchaseForm({ meta, data }: { meta: PageMeta; data: VendorsData }) {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const { baseline, savePurchase } = useSession();
  const live = useVendors(data);
  const formId = useId();

  const preset = live.productById.get(params.get('product') ?? '');
  const presetVendor = live.vendorById.get(preset?.vendorId ?? params.get('vendor') ?? '');
  const lineOf = (key: number, productId: string): LineDraft => {
    const p = live.productById.get(productId);
    return {
      key,
      productId,
      quantity: p && p.suggested > 0 ? String(p.suggested) : '',
      cost: p?.cost ? String(p.cost) : '',
    };
  };

  const [vendorId, setVendorId] = useState(presetVendor?.id ?? '');
  const [expectedOn, setExpectedOn] = useState(shiftDays(data.today, presetVendor?.leadDays ?? 3));
  const [location, setLocation] = useState<LocationId>('main');
  const [lines, setLines] = useState<LineDraft[]>([lineOf(1, preset?.id ?? '')]);
  const [nextKey, setNextKey] = useState(2);
  const [submitted, setSubmitted] = useState(false);

  const products = live.products.filter((p) => p.vendorId === vendorId);
  const low = products.filter((p) => p.low);
  const missingLow = low.filter((p) => !lines.some((l) => l.productId === p.id));
  const parsed = lines.map((l) => ({
    productId: l.productId,
    quantity: parseQuantity(l.quantity) ?? 0,
    cost: parseCost(l.cost) ?? 0,
  }));

  function validate() {
    const seen = new Set<string>();
    const line: Record<number, LineErrors> = {};
    for (const l of lines) {
      const e: LineErrors = {};
      if (!l.productId) e.product = 'Choose a product.';
      else if (seen.has(l.productId)) e.product = 'This product is already on the order.';
      seen.add(l.productId);
      if (parseQuantity(l.quantity) === null) e.quantity = 'Enter a whole number.';
      if (parseCost(l.cost) === null) e.cost = 'Enter a price.';
      if (e.product || e.quantity || e.cost) line[l.key] = e;
    }
    return {
      vendor: vendorId ? undefined : 'Choose the vendor.',
      expectedOn: !isIsoDate(expectedOn)
        ? 'Enter the date as YYYY-MM-DD.'
        : expectedOn < data.today
          ? 'This day has passed.'
          : undefined,
      line,
    };
  }
  const found = validate();
  const valid = !found.vendor && !found.expectedOn && Object.keys(found.line).length === 0;
  const errors: Partial<typeof found> & Pick<typeof found, 'line'> = submitted
    ? found
    : { line: {} };

  function changeVendor(id: string) {
    setVendorId(id);
    const vendor = live.vendorById.get(id);
    if (vendor) setExpectedOn(shiftDays(data.today, vendor.leadDays));
    // Lines must be this vendor's products.
    setLines((current) => {
      const kept = current.filter((l) => live.productById.get(l.productId)?.vendorId === id);
      return kept.length > 0
        ? kept
        : [{ key: current[0].key, productId: '', quantity: '', cost: '' }];
    });
  }

  function update(key: number, patch: Partial<LineDraft>) {
    setLines((current) => current.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function addLow() {
    setLines((current) => [
      ...current.filter((l) => l.productId),
      ...missingLow.map((p, i) => lineOf(nextKey + i, p.id)),
    ]);
    setNextKey((k) => k + missingLow.length);
  }

  function save() {
    setSubmitted(true);
    if (!valid) {
      toast({
        title: 'Check the order',
        description: 'Some fields need attention.',
        variant: 'error',
      });
      return focusFirstError(formId);
    }
    const id = nextPurchaseId(live.orders);
    savePurchase({
      id,
      vendorId,
      orderedOn: data.today,
      expectedOn,
      location,
      status: 'ordered',
      lines: parsed,
      transit: null,
      events: [{ at: `${baseline.today}T${baseline.now}`, title: 'Order placed' }],
      receiptId: null,
    });
    toast({
      title: `${id} placed`,
      description: 'Send it to the vendor yourself for now.',
    });
    router.push(`/vendors?tab=orders&o=${id}`);
  }

  return (
    <FormPage
      meta={meta}
      formId={formId}
      cancelHref="/vendors?tab=orders"
      submitLabel="Place order"
      onSubmit={save}
    >
      <div className="grid items-start gap-[23px] @min-[900px]:grid-cols-[minmax(0,380fr)_minmax(0,896fr)] phone:gap-3.5">
        <FormSection title="Order">
          <div className="grid gap-3">
            <Field spacing="none" label="Vendor" error={errors.vendor}>
              {(p) => (
                <Select
                  {...p}
                  tone="card"
                  value={vendorId}
                  placeholder="Choose a vendor"
                  onChange={(e) => changeVendor(e.target.value)}
                  options={live.vendors.map((v) => ({ value: v.id, label: v.name }))}
                />
              )}
            </Field>
            <Field spacing="none" label="Deliver to">
              {(p) => (
                <Select
                  {...p}
                  tone="card"
                  value={location}
                  onChange={(e) => setLocation(e.target.value as LocationId)}
                  options={data.locations.map((l) => ({ value: l.id, label: l.short }))}
                />
              )}
            </Field>
            <Field
              spacing="none"
              label="Expected on"
              error={errors.expectedOn}
              hint={
                vendorId
                  ? `Usually ${live.vendorById.get(vendorId)?.leadDays} days after the order.`
                  : undefined
              }
            >
              {(p) => (
                <Input
                  {...p}
                  tone="card"
                  type="date"
                  value={expectedOn}
                  onChange={(e) => setExpectedOn(e.target.value)}
                />
              )}
            </Field>
          </div>
        </FormSection>

        <FormSection
          title="Products"
          description={
            vendorId
              ? low.length > 0
                ? `${low.length} of this vendor's products ${low.length === 1 ? 'is' : 'are'} below the reorder level.`
                : 'None of this vendor’s products is below its reorder level.'
              : 'Choose the vendor first: lines list their products.'
          }
          action={
            missingLow.length > 0 && (
              <Button variant="accent" size="sm" onClick={addLow}>
                Add low stock items
              </Button>
            )
          }
        >
          <div
            aria-hidden
            className="mb-1.5 grid grid-cols-[minmax(0,1fr)_110px_120px_84px_40px] gap-3 text-xs font-semibold @max-[560px]:hidden"
          >
            <span>Product</span>
            <span>Quantity</span>
            <span>Price per unit</span>
            <span className="text-right">Amount</span>
          </div>
          <ul className="grid gap-3 @max-[560px]:gap-5">
            {lines.map((l, index) => {
              const e = errors.line[l.key];
              const product = live.productById.get(l.productId);
              return (
                <li
                  key={l.key}
                  className={cn(
                    'grid grid-cols-[minmax(0,1fr)_110px_120px_84px_40px] items-start gap-3',
                    '@max-[560px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_40px] @max-[560px]:[&>div>label]:not-sr-only',
                    index > 0 && 'reveal',
                  )}
                >
                  <Field
                    spacing="none"
                    label={`Product, line ${index + 1}`}
                    hideLabel
                    error={e?.product}
                    hint={
                      product
                        ? `${formatNumber(product.available)} available${product.low ? ', low' : ''}`
                        : undefined
                    }
                    className="@max-[560px]:col-span-3"
                  >
                    {(p) => (
                      <Select
                        {...p}
                        tone="card"
                        disabled={!vendorId}
                        value={l.productId}
                        placeholder="Choose a product"
                        onChange={(ev) => update(l.key, lineOf(l.key, ev.target.value))}
                        options={products.map((x) => ({ value: x.id, label: x.name }))}
                      />
                    )}
                  </Field>
                  <Field
                    spacing="none"
                    label={`Quantity, line ${index + 1}`}
                    hideLabel
                    error={e?.quantity}
                  >
                    {(p) => (
                      <Input
                        {...p}
                        tone="card"
                        inputMode="numeric"
                        autoComplete="off"
                        value={l.quantity}
                        onChange={(ev) => update(l.key, { quantity: ev.target.value })}
                      />
                    )}
                  </Field>
                  <Field
                    spacing="none"
                    label={`Price per unit in rupees, line ${index + 1}`}
                    hideLabel
                    error={e?.cost}
                  >
                    {(p) => (
                      <Input
                        {...p}
                        tone="card"
                        prefix="₹"
                        inputMode="decimal"
                        autoComplete="off"
                        value={l.cost}
                        onChange={(ev) => update(l.key, { cost: ev.target.value })}
                      />
                    )}
                  </Field>
                  <p className="pt-[10px] text-right text-[13px] font-semibold tabular-nums @max-[560px]:order-last @max-[560px]:col-span-3 @max-[560px]:pt-0">
                    <span className="sr-only">Amount: </span>
                    {formatINR(parsed[index].quantity * parsed[index].cost)}
                  </p>
                  <IconButton
                    icon={X}
                    weight="bold"
                    className="@max-[560px]:mt-[22px]"
                    aria-label={`Remove line ${index + 1}`}
                    disabled={lines.length === 1}
                    onClick={() => setLines((current) => current.filter((x) => x.key !== l.key))}
                  />
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <Button
              variant="ghost"
              size="sm"
              disabled={!vendorId}
              onClick={() => {
                setLines((current) => [...current, lineOf(nextKey, '')]);
                setNextKey((k) => k + 1);
              }}
            >
              <Plus size={14} weight="bold" aria-hidden />
              Add line
            </Button>
            <p className="text-[13px]" aria-live="polite">
              <span className="text-muted">{formatNumber(purchaseUnits(parsed))} units · </span>
              <span className="text-[17px] font-bold tabular-nums">
                {formatINR(purchaseTotal(parsed))}
              </span>
            </p>
          </div>
        </FormSection>
      </div>
    </FormPage>
  );
}
