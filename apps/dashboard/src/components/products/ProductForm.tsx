'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Plus, Trash, Truck } from '@phosphor-icons/react/ssr';
import { ActionBar } from '@/components/form/ActionBar';
import { FormSection } from '@/components/form/FormSection';
import { MediaUploader } from '@/components/form/MediaUploader';
import { useBeforeUnload } from '@/components/form/useBeforeUnload';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { useLiveStock, useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Chip, type ChipVariant } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { getPageMeta } from '@/config/pages';
import { cn } from '@/lib/cn';
import { newProductId } from '@/lib/data/productRules';
import { formatDate, formatINR, formatNumber, formatTime } from '@/lib/format';
import { FOCUS_RING, FOCUS_WITHIN_RING } from '@/lib/ui';
import { parseCount } from '@/lib/validate';
import type {
  ProductChannel,
  ProductDetail,
  ProductFormOptions,
  ProductStatus,
} from '@/types/product';
import {
  initialValues,
  locationRows,
  margin,
  snapshot,
  stockChanges,
  toProduct,
  validate,
  type ProductFormValues,
  type VariantDraft,
} from './productFormModel';

export interface ProductFormProps {
  /** null: Add product (empty form). */
  product: ProductDetail | null;
  options: ProductFormOptions;
  /** The drop area's artwork, rendered on the server. */
  illustration: ReactNode;
}

const STATUS_LABELS: Record<ProductStatus, string> = {
  active: 'Active',
  draft: 'Draft',
  archived: 'Archived',
};
const STATUS_CHIP: Record<ProductStatus, ChipVariant> = {
  active: 'accent',
  draft: 'neutral',
  archived: 'neutral',
};
const CHANNELS: Record<ProductChannel, { label: string; variant: ChipVariant }> = {
  retail: { label: 'Retail', variant: 'accent' },
  contract: { label: 'Contract', variant: 'neutral' },
};

function statusHint(status: ProductStatus, channels: ProductChannel[]): string {
  if (status === 'draft') return 'Hidden from customers until you set it to Active.';
  if (status === 'archived') return 'Hidden from customers. Kept for order history.';
  const both = channels.includes('retail') && channels.includes('contract');
  if (both) return 'Visible in the customer app and to contract customers.';
  return channels.includes('retail')
    ? 'Visible in the customer app.'
    : 'Visible to contract customers.';
}

/** Saving is simulated for this long, so the button's loading state is visible. */
const MOCK_SAVE_MS = 600;
const SAVE_LABEL = 'Save product';

/**
 * Product edit and Add product (10-product-edit). Controlled state; validation runs on submit
 * and then live. Saved for the session only (SessionProvider): the Products list, Create order
 * and quick search show the saved values, and units changed here go into stock as count
 * corrections. A new product opens on its own page.
 */
export function ProductForm({ product: stored, options, illustration }: ProductFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const { baseline, changes, saveProduct } = useSession();
  const stock = useLiveStock();
  const isNew = stored === null;
  const product = stored && (changes.products[stored.id] ?? stored);
  const line = stock.find((l) => l.productId === product?.id);

  const [values, setValues] = useState<ProductFormValues>(() =>
    initialValues(
      product && { ...product, locations: locationRows(line, baseline.locations) },
      options.locations,
    ),
  );
  const [saved, setSaved] = useState(() => snapshot(values));
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [focusRequest, setFocusRequest] = useState(0);

  const skuOwner = (sku: string) =>
    stock.find((l) => l.productId !== product?.id && l.sku.toLowerCase() === sku.toLowerCase())
      ?.name;
  const dirty = snapshot(values) !== saved;
  const errors = submitted ? validate(values, skuOwner) : {};
  const errorCount = Object.keys(errors).length;
  useBeforeUnload(dirty);

  // After a failed submit, move focus to the first invalid control in page order.
  useEffect(() => {
    if (focusRequest === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [focusRequest]);

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));
  const setVariant = (id: string, patch: Partial<VariantDraft>) =>
    setValues((v) => ({
      ...v,
      variants: v.variants.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    }));

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    // Enter in a field submits too. An unchanged saved product has nothing to save: say so.
    if (!isNew && !dirty) {
      toast({ title: 'No changes to save' });
      return;
    }
    setSubmitted(true);
    if (Object.keys(validate(values, skuOwner)).length > 0) {
      setFocusRequest((n) => n + 1);
      return;
    }
    // Kept in the session; nothing leaves the browser.
    // TODO(api): send the values to the products API here and handle its errors.
    setSaving(true);
    window.setTimeout(() => {
      const id =
        product?.id ?? newProductId(values.name, (x) => stock.some((l) => l.productId === x));
      const wasNew = isNew || changes.products[id]?.isNew === true;
      saveProduct(
        {
          ...toProduct(values, product, { id, updatedAt: `${baseline.today}T${baseline.now}` }),
          isNew: wasNew,
        },
        stockChanges(values, id, line, baseline.locations),
      );
      setSaving(false);
      setSaved(snapshot(values));
      setSubmitted(false);
      // The saved product uses the picked photos now, so the uploader must not revoke them.
      setValues((v) => ({ ...v, images: v.images.map((i) => ({ ...i, local: false })) }));
      toast({ title: isNew ? `${values.name.trim()} added` : 'Product saved' });
      if (isNew) router.push(`/products/${id}`);
    }, MOCK_SAVE_MS);
  }

  function cancel() {
    if (dirty) setConfirmOpen(true);
    else router.push('/products');
  }

  const meta = product
    ? getPageMeta('/products/[id]', { name: product.name })
    : getPageMeta('/products/new');
  // 10-product-edit: "Edit product · last saved 4 Dec, 9:42 am".
  const lastSaved = product?.updatedAt
    ? ` · last saved ${formatDate(product.updatedAt.slice(0, 10), 'day')}, ${formatTime(product.updatedAt.slice(11, 16))}`
    : '';
  const profit = margin(values.price, values.cost);
  const channels = product?.channels ?? ['retail', 'contract'];
  const nextVariant = useRef(0);

  const saveButton = (
    // Always enabled: pressed with no changes, it says "No changes to save" (onSubmit).
    <Button type="submit" form={formId} loading={saving}>
      {!saving && <Check size={16} weight="bold" aria-hidden />}
      {SAVE_LABEL}
    </Button>
  );

  return (
    <PageFrame
      scroll="page"
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={`${meta.subtitle}${lastSaved}`}
          spacing="tight"
          phoneActions="bar"
          actions={
            <>
              {product && (
                <Button
                  variant="secondary"
                  icon={Truck}
                  href={`/products?view=deliveries&product=${product.id}`}
                >
                  Deliveries
                </Button>
              )}
              {saveButton}
            </>
          }
        />
      }
    >
      <form
        id={formId}
        ref={formRef}
        noValidate
        onSubmit={onSubmit}
        aria-label={isNew ? 'New product' : `Edit ${meta.title}`}
        // 10-product-edit: cards start at y 140, like the list card on Products.
        className="@container mt-[3px]"
      >
        {/* 527 / 439 / 290px columns, 23px apart, at 1440 with the rail closed. They stack when
            the form is under 960px wide: a 1100px window with the rail closed, about 1280px open. */}
        <div className="grid items-start gap-[23px] @min-[960px]:grid-cols-[minmax(0,527fr)_minmax(0,439fr)_minmax(0,290fr)] phone:gap-3.5">
          <div className="flex min-w-0 flex-col gap-[23px] phone:gap-3.5">
            <FormSection>
              <div className="flex flex-col gap-3">
                <Field spacing="none" label="Title" error={errors.name}>
                  {(p) => (
                    <Input
                      {...p}
                      tone="card"
                      value={values.name}
                      onChange={(e) => set('name', e.target.value)}
                      placeholder="e.g. Floor cleaner 5 L"
                    />
                  )}
                </Field>
                <Field spacing="none" label="Description">
                  {(p) => (
                    <Textarea
                      {...p}
                      tone="card"
                      value={values.description}
                      onChange={(e) => set('description', e.target.value)}
                      placeholder="What it is, how to use it, what it smells like."
                      // 10-product-edit: no resize grip.
                      resize={false}
                    />
                  )}
                </Field>
                <MediaUploader
                  label="Media"
                  items={values.images}
                  onChange={(images) => set('images', images)}
                  illustration={illustration}
                  hint="First image is the main photo; use the star on a thumbnail to make it the main one. Link images to variants like 1 L or 5 L later."
                />
              </div>
            </FormSection>

            <FormSection title="Variants">
              <VariantsTable
                option={values.variantOption}
                rows={values.variants}
                errors={errors}
                onChange={setVariant}
                onRemove={(id) =>
                  set(
                    'variants',
                    values.variants.filter((row) => row.id !== id),
                  )
                }
                onAdd={() => {
                  nextVariant.current += 1;
                  set('variants', [
                    ...values.variants,
                    { id: `new-${nextVariant.current}`, value: '', price: '', sku: '', stock: '' },
                  ]);
                }}
              />
            </FormSection>
          </div>

          <div className="flex min-w-0 flex-col gap-[23px] phone:gap-3.5">
            <FormSection title="Pricing">
              <div className="grid grid-cols-3 gap-x-[13px] gap-y-3 phone:grid-cols-2">
                <Field spacing="none" label="Price" error={errors.price}>
                  {(p) => (
                    <MoneyInput {...p} value={values.price} onChange={(v) => set('price', v)} />
                  )}
                </Field>
                <Field spacing="none" label="Compare at price" error={errors.compareAtPrice}>
                  {(p) => (
                    <MoneyInput
                      {...p}
                      value={values.compareAtPrice}
                      onChange={(v) => set('compareAtPrice', v)}
                    />
                  )}
                </Field>
                <Field spacing="none" label="Cost per item" error={errors.cost}>
                  {(p) => (
                    <MoneyInput {...p} value={values.cost} onChange={(v) => set('cost', v)} />
                  )}
                </Field>
                <Field spacing="none" label="GST rate" error={errors.gstRate}>
                  {(p) => (
                    <Input
                      {...p}
                      tone="card"
                      fit
                      inputMode="decimal"
                      value={values.gstRate}
                      onChange={(e) => set('gstRate', e.target.value)}
                      suffix="%"
                    />
                  )}
                </Field>
                <Field spacing="none" label="HSN code">
                  {(p) => (
                    <Input
                      {...p}
                      tone="card"
                      inputMode="numeric"
                      value={values.hsnCode}
                      onChange={(e) => set('hsnCode', e.target.value)}
                    />
                  )}
                </Field>
                <div className="flex flex-col gap-1.5">
                  <p className="text-xs font-semibold text-ink">Margin</p>
                  <p className="flex h-[38px] items-center gap-1.5">
                    {profit ? (
                      <>
                        <span className="text-[15px] font-bold text-link">
                          {`${profit.percent.toFixed(1)}%`}
                        </span>
                        <span className="text-[11px] text-muted">
                          {`profit ${formatINR(Math.round(profit.profit))}`}
                        </span>
                      </>
                    ) : (
                      <span className="text-[13px] text-muted">Add price and cost</span>
                    )}
                  </p>
                </div>
              </div>
            </FormSection>

            <FormSection title="Inventory">
              {/* A field needs about 127px for a 13-digit barcode: three across from a 410px card
                  body, two (SKU and Barcode, then Reorder level) from 270px, else one. */}
              <div className="@container/inventory">
                <div className="grid grid-cols-1 gap-x-[13px] gap-y-3 @min-[270px]/inventory:grid-cols-2 @min-[410px]/inventory:grid-cols-3">
                  <Field spacing="none" label="SKU" error={errors.sku}>
                    {(p) => (
                      <Input
                        {...p}
                        tone="card"
                        value={values.sku}
                        onChange={(e) => set('sku', e.target.value)}
                        autoCapitalize="characters"
                        spellCheck={false}
                      />
                    )}
                  </Field>
                  <Field spacing="none" label="Barcode">
                    {(p) => (
                      <Input
                        {...p}
                        tone="card"
                        inputMode="numeric"
                        value={values.barcode}
                        onChange={(e) => set('barcode', e.target.value)}
                      />
                    )}
                  </Field>
                  <Field spacing="none" label="Reorder level" error={errors.reorderLevel}>
                    {(p) => (
                      <Input
                        {...p}
                        tone="card"
                        fit
                        inputMode="numeric"
                        value={values.reorderLevel}
                        onChange={(e) => set('reorderLevel', e.target.value)}
                        suffix={' units'}
                      />
                    )}
                  </Field>
                </div>
              </div>
              <LocationsTable
                rows={values.locations}
                errors={errors}
                onChange={(i, available) =>
                  set(
                    'locations',
                    values.locations.map((loc, j) => (j === i ? { ...loc, available } : loc)),
                  )
                }
              />
            </FormSection>
          </div>

          <div className="flex min-w-0 flex-col gap-[23px] phone:gap-3.5">
            <FormSection
              title="Status"
              action={
                <Chip dot variant={STATUS_CHIP[values.status]}>
                  {STATUS_LABELS[values.status]}
                </Chip>
              }
            >
              <Field
                spacing="none"
                hideLabel
                label="Status"
                hint={statusHint(values.status, channels)}
              >
                {(p) => (
                  <Select
                    {...p}
                    tone="card"
                    value={values.status}
                    onChange={(e) => set('status', e.target.value as ProductStatus)}
                  >
                    {options.statuses.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <div className="mt-[9px] flex flex-wrap items-center gap-2">
                <span className="mr-auto text-[13px] whitespace-nowrap">Visible to</span>
                {channels.map((c) => (
                  <Chip key={c} dot variant={CHANNELS[c].variant}>
                    {CHANNELS[c].label}
                  </Chip>
                ))}
              </div>
            </FormSection>

            <FormSection title="Organisation">
              <div className="flex flex-col gap-3">
                <SuggestField
                  label="Category"
                  value={values.category}
                  onChange={(v) => set('category', v)}
                  suggestions={options.categories}
                />
                <SuggestField
                  label="Manufacturer"
                  value={values.vendor}
                  onChange={(v) => set('vendor', v)}
                  suggestions={options.vendors}
                />
                <Field spacing="none" label="Tags">
                  {(p) => (
                    <Input
                      {...p}
                      tone="card"
                      value={values.tags}
                      placeholder="Separate tags with commas"
                      onChange={(e) => set('tags', e.target.value)}
                    />
                  )}
                </Field>
              </div>
            </FormSection>
          </div>
        </div>

        <ActionBar
          // Phones: the page's own bar has the same buttons.
          className="phone:hidden"
          open={dirty || errorCount > 0}
          message={
            errorCount > 0
              ? `${errorCount} ${errorCount === 1 ? 'field needs' : 'fields need'} attention`
              : 'Unsaved changes'
          }
        >
          <Button variant="secondary" onClick={cancel}>
            Cancel
          </Button>
          <Button type="submit" variant="accent" loading={saving} disabled={!isNew && !dirty}>
            {SAVE_LABEL}
          </Button>
        </ActionBar>
      </form>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Discard changes?"
        description="Your edits to this product have not been saved. Discarding them cannot be undone."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Keep editing
            </Button>
            <Button
              onClick={() => {
                setConfirmOpen(false);
                router.push('/products');
              }}
            >
              Discard
            </Button>
          </>
        }
      />
    </PageFrame>
  );
}

/** Money input: a "₹" text prefix, decimal keyboard, no spinner (type text). */
function MoneyInput({
  value,
  onChange,
  ...field
}: {
  value: string;
  onChange: (value: string) => void;
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
}) {
  return (
    <Input
      {...field}
      tone="card"
      prefix="₹"
      inputMode="decimal"
      autoComplete="off"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/** Free text with suggestions from existing products (a native datalist). */
function SuggestField({
  label,
  value,
  onChange,
  suggestions,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
}) {
  const listId = useId();
  return (
    <Field spacing="none" label={label}>
      {(p) => (
        <>
          <Input
            {...p}
            tone="card"
            list={listId}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
          <datalist id={listId}>
            {suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </>
      )}
    </Field>
  );
}

/** A table cell input that reads as plain text until hovered or focused. */
function CellInput({
  label,
  value,
  onChange,
  error,
  align = 'left',
  bold = false,
  prefix,
  numeric,
  caption,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  align?: 'left' | 'right';
  bold?: boolean;
  prefix?: string;
  numeric?: 'decimal' | 'numeric';
  /** Phones: the column's name over the field, where the table has no head. */
  caption?: string;
}) {
  const errorId = useId();
  return (
    <span className="flex flex-col">
      {caption && (
        <span aria-hidden className="mb-1 hidden text-[11px] text-muted phone:block">
          {caption}
        </span>
      )}
      <span
        className={cn(
          'flex h-8 items-center gap-0.5 rounded-full px-2.5 hover:bg-surface has-[:focus-visible]:bg-surface phone:border phone:border-ice phone:bg-surface phone:px-3 touch:h-11',
          FOCUS_WITHIN_RING,
          align === 'right' && 'justify-end',
          error && 'outline-2 outline-offset-1 outline-status-red',
        )}
      >
        {prefix && <span aria-hidden>{prefix}</span>}
        <input
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          inputMode={numeric}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            'min-w-0 bg-transparent outline-none focus-visible:outline-none touch:h-full',
            // Right-aligned cells size to their value so a "₹" prefix sits next to it.
            align === 'right'
              ? '[field-sizing:content] min-w-[2ch] text-right tabular-nums phone:w-full'
              : 'w-full',
            caption && 'phone:text-left',
            bold && 'font-semibold',
          )}
        />
      </span>
      {error && (
        <span id={errorId} className="reveal px-2.5 text-[11px] text-status-red">
          {error}
        </span>
      )}
    </span>
  );
}

const TH =
  'h-[37px] px-2.5 whitespace-nowrap text-[11px] font-semibold tracking-[0.08em] text-muted uppercase';

function VariantsTable({
  option,
  rows,
  errors,
  onChange,
  onRemove,
  onAdd,
}: {
  option: string;
  rows: VariantDraft[];
  errors: Record<string, string>;
  onChange: (id: string, patch: Partial<VariantDraft>) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
}) {
  const values = rows.map((r) => r.value.trim()).filter(Boolean);
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const add = () => {
    onAdd();
    // Put the cursor in the new row's first cell.
    requestAnimationFrame(() =>
      bodyRef.current?.querySelector<HTMLInputElement>('tr:last-child input')?.focus(),
    );
  };
  return (
    <>
      <p className="flex flex-wrap items-center gap-2 text-[12px]">
        <span className="text-muted">Option:</span>
        <span className="mr-2 font-semibold">{option || 'None yet'}</span>
        <span className="text-muted">Values:</span>
        {values.length ? (
          values.map((v) => (
            <Chip key={v} dot className="text-[12px]">
              {v}
            </Chip>
          ))
        ) : (
          <span className="text-muted">none</span>
        )}
      </p>
      {/* Step 15: fixed columns sized to their values, so the table fits its card in the
          three-column form (about 330px at its narrowest); SKU takes the rest. */}
      {/* Phones: each variant is two lines of labelled fields. */}
      <div className="mt-[13px] overflow-x-auto phone:overflow-visible">
        <table className="w-full min-w-[300px] table-fixed border-collapse text-[13px] phone:block phone:min-w-0">
          <caption className="sr-only">Variants</caption>
          <thead className="phone:hidden">
            <tr className="border-b border-line">
              <th scope="col" className={cn(TH, 'w-[78px] text-left')}>
                Variant
              </th>
              <th scope="col" className={cn(TH, 'w-[72px] text-right')}>
                Price
              </th>
              <th scope="col" className={cn(TH, 'text-left')}>
                SKU
              </th>
              <th scope="col" className={cn(TH, 'w-[68px] text-right')}>
                Stock
              </th>
              <th scope="col" className="w-8 touch:w-11">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody ref={bodyRef} className="phone:block">
            {rows.map((row, index) => {
              const name = row.value.trim() || 'new variant';
              const key = (f: string) => errors[`variant-${row.id}-${f}`];
              return (
                <tr
                  key={row.id}
                  className="border-b border-line-soft align-top last:border-0 phone:grid phone:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_44px] phone:gap-x-2 phone:py-1.5"
                >
                  <td className="py-[5px]">
                    <CellInput
                      label={`${option || 'Option'} value, row ${index + 1}`}
                      caption={option || 'Variant'}
                      value={row.value}
                      bold
                      error={key('value')}
                      onChange={(value) => onChange(row.id, { value })}
                    />
                  </td>
                  <td className="py-[5px]">
                    <CellInput
                      label={`Price for ${name}`}
                      caption="Price"
                      value={row.price}
                      prefix="₹"
                      align="right"
                      numeric="decimal"
                      error={key('price')}
                      onChange={(price) => onChange(row.id, { price })}
                    />
                  </td>
                  <td className="py-[5px] phone:col-start-1">
                    <CellInput
                      label={`SKU for ${name}`}
                      caption="SKU"
                      value={row.sku}
                      error={key('sku')}
                      onChange={(sku) => onChange(row.id, { sku })}
                    />
                  </td>
                  <td className="py-[5px]">
                    <CellInput
                      label={`Stock for ${name}`}
                      caption="Stock"
                      value={row.stock}
                      align="right"
                      numeric="numeric"
                      error={key('stock')}
                      onChange={(stock) => onChange(row.id, { stock })}
                    />
                  </td>
                  <td className="py-[5px] text-right phone:col-start-3 phone:row-start-1 phone:pt-[26px]">
                    <button
                      type="button"
                      onClick={() => onRemove(row.id)}
                      aria-label={`Remove variant ${name}`}
                      className={cn(
                        'grid size-8 place-items-center rounded-full text-muted hover:bg-surface hover:text-status-red touch:size-11',
                        FOCUS_RING,
                      )}
                    >
                      <Trash size={15} weight="duotone" aria-hidden />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Button variant="ghost" size="sm" onClick={add} className="mt-2">
        <Plus size={14} weight="bold" aria-hidden />
        Add variant
      </Button>
    </>
  );
}

function LocationsTable({
  rows,
  errors,
  onChange,
}: {
  rows: ProductFormValues['locations'];
  errors: Record<string, string>;
  onChange: (index: number, available: string) => void;
}) {
  return (
    // Step 15: no width floor; long location names wrap, so the table fits its card in the
    // three-column form (about 265px at its narrowest).
    <div className="mt-[11px] overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <caption className="sr-only">Stock by location</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className={cn(TH, 'text-left')}>
              Location
            </th>
            <th scope="col" className={cn(TH, 'w-[84px] text-right')}>
              Available
            </th>
            <th scope="col" className={cn(TH, 'w-[72px] text-right')}>
              On hand
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const available = parseCount(row.available);
            return (
              <tr key={row.name} className="border-b border-line-soft align-top last:border-0">
                <td className="h-[43px] px-2.5 align-middle">{row.name}</td>
                <td className="py-[5px]">
                  <CellInput
                    label={`Available at ${row.name}`}
                    value={row.available}
                    align="right"
                    numeric="numeric"
                    error={errors[`location-${i}`]}
                    onChange={(value) => onChange(i, value)}
                  />
                </td>
                <td className="px-2.5 text-right align-middle font-semibold tabular-nums">
                  {available === null ? (
                    <span className="font-normal text-muted">Not set</span>
                  ) : (
                    formatNumber(available + row.reserved)
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
