'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { Barcode, Camera } from '@phosphor-icons/react/ssr';
import { Facts, TextLink } from '@/components/detail/parts';
import { focusFirstError } from '@/components/form/focusFirstError';
import { FormPage } from '@/components/form/FormPage';
import { FormSection } from '@/components/form/FormSection';
import { useAccount } from '@/components/session/AccountProvider';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { getPageMeta } from '@/config/pages';
import {
  barcodeError,
  batchErrors,
  cleanBarcode,
  productByBarcode,
  readScan,
  type BatchDraft,
} from '@/lib/data/storeRules';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import type { StoreProduct, StoresData } from '@/types/store';
import { CameraScanner } from './CameraScanner';
import { NoStore } from './StoreAccess';
import { useStores } from './useStores';

const NEW_BATCH: BatchDraft = {
  batchNo: '',
  madeOn: '',
  expiresOn: '',
  noExpiry: false,
  quantity: '',
};
const NEW_PRODUCT = { name: '', unit: '', category: '', vendor: '', price: '' };

/**
 * Add stock to a store: scan a barcode (a USB or Bluetooth scanner types it and presses Enter,
 * the camera reads it, or it is typed), check the product, then enter the batch from the pack. A
 * barcode that is not in the catalogue makes a product of the store's own. The form clears after
 * each save, ready for the next pack.
 */
export function StoreStockForm({
  storeId,
  data,
  notFound,
}: {
  storeId: string;
  data: StoresData;
  notFound: ReactNode;
}) {
  const params = useSearchParams();
  const { user } = useAccount();
  const { baseline, changes, addStoreStock } = useSession();
  const { toast } = useToast();
  const live = useStores(data);
  const formId = useId();
  const barcodeRef = useRef<HTMLInputElement>(null);
  const batchRef = useRef<HTMLInputElement>(null);

  const [barcode, setBarcode] = useState(() => cleanBarcode(params.get('code') ?? ''));
  const [camera, setCamera] = useState(false);
  const [batch, setBatch] = useState(NEW_BATCH);
  const [own, setOwn] = useState(NEW_PRODUCT);
  const [submitted, setSubmitted] = useState(false);

  const store = live.stores.find((s) => s.id === storeId);
  if (!store)
    return live.isManager && data.stores.some((s) => s.id === storeId) ? (
      <NoStore other />
    ) : (
      notFound
    );

  const meta = getPageMeta('/stores/[id]/add', { name: store.name });
  const code = cleanBarcode(barcode);
  const codeProblem = barcodeError(barcode);
  const product = codeProblem ? undefined : productByBarcode(live.products, code, storeId);
  const isNew = codeProblem === null && !product;
  const item = product && live.itemsOf(storeId).find((i) => i.product.id === product.id);
  const added = changes.storeBatches.filter((b) => b.storeId === storeId).reverse();

  const price = Number(own.price);
  const ownErrors = isNew
    ? {
        name: own.name.trim() ? undefined : 'Enter the product’s name.',
        unit: own.unit.trim() ? undefined : 'Enter how it is sold, like Bottle.',
        category: own.category ? undefined : 'Choose a category.',
        price:
          /^\d+(\.\d{1,2})?$/.test(own.price.trim()) && price > 0
            ? undefined
            : 'Enter a price above 0.',
      }
    : {};
  const errors: ReturnType<typeof batchErrors> & {
    barcode?: string;
    name?: string;
    unit?: string;
    category?: string;
    price?: string;
  } = submitted
    ? { barcode: codeProblem ?? undefined, ...ownErrors, ...batchErrors(batch, data.today) }
    : // A complete barcode that cannot be right is worth saying at once.
      { barcode: code.length >= 12 && codeProblem ? codeProblem : undefined };

  /** Takes what a scanner or the camera read, and moves on to the batch. */
  function take(text: string) {
    const scan = readScan(text);
    setBarcode(scan.code);
    setCamera(false);
    setBatch((b) => ({
      ...b,
      batchNo: scan.batchNo ?? b.batchNo,
      madeOn: scan.madeOn ?? b.madeOn,
      expiresOn: scan.expiresOn ?? b.expiresOn,
    }));
    if (barcodeError(scan.code) === null) requestAnimationFrame(() => batchRef.current?.focus());
  }

  function save() {
    setSubmitted(true);
    const wrong =
      codeProblem !== null ||
      Object.values(ownErrors).some(Boolean) ||
      Object.keys(batchErrors(batch, data.today)).length > 0;
    if (wrong || !store) {
      toast({
        title: 'Check the details',
        description: 'Some fields need attention.',
        variant: 'error',
      });
      return focusFirstError(formId);
    }
    const created: StoreProduct | null = product
      ? null
      : {
          id: `${storeId}-${code}`,
          name: own.name.trim(),
          sku: null,
          barcode: code,
          unit: own.unit.trim(),
          category: own.category,
          vendor: own.vendor.trim() || 'Local supplier',
          image: null,
          price,
          storeId,
        };
    const target = product ?? created;
    if (!target) return;
    const units = Number(batch.quantity);
    addStoreStock(
      {
        id: `bat-new-${changes.storeBatches.length + 1}`,
        storeId,
        productId: target.id,
        batchNo: batch.batchNo.trim(),
        madeOn: batch.madeOn,
        expiresOn: batch.noExpiry ? null : batch.expiresOn,
        quantity: units,
        addedOn: baseline.today,
        addedBy: user?.name ?? '',
      },
      created,
    );
    toast({
      title: `${target.name} added`,
      description: `${formatNumber(units)} ${units === 1 ? 'unit' : 'units'} at ${store.name}. Scan the next one.`,
    });
    setBarcode('');
    setBatch(NEW_BATCH);
    setOwn(NEW_PRODUCT);
    setSubmitted(false);
    barcodeRef.current?.focus();
  }

  const setB =
    (key: 'batchNo' | 'madeOn' | 'expiresOn' | 'quantity') => (e: { target: { value: string } }) =>
      setBatch((b) => ({ ...b, [key]: e.target.value }));
  const setO = (key: keyof typeof NEW_PRODUCT) => (e: { target: { value: string } }) =>
    setOwn((o) => ({ ...o, [key]: e.target.value }));
  const back = live.isManager ? '/stores' : `/stores/${storeId}`;

  return (
    <FormPage
      meta={meta}
      formId={formId}
      cancelHref={back}
      cancelLabel={added.length > 0 ? 'Done' : 'Cancel'}
      submitLabel="Add to store"
      onSubmit={save}
    >
      <div className="grid items-start gap-[23px] @min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] phone:gap-3.5">
        <FormSection
          title="1. Scan the product"
          description="Point a barcode scanner at the pack, use the camera, or type the number under the bars."
        >
          <div className="flex items-start gap-2.5">
            <Field spacing="none" label="Barcode" error={errors.barcode} className="flex-1">
              {(p) => (
                <Input
                  {...p}
                  ref={barcodeRef}
                  tone="card"
                  prefixIcon={Barcode}
                  autoFocus
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="8901234567894"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  onKeyDown={(e) => {
                    // A scanner ends with Enter: that finds the product, it does not save.
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    take(e.currentTarget.value);
                  }}
                />
              )}
            </Field>
            {!camera && (
              <Button
                variant="secondary"
                icon={Camera}
                className="mt-[22px]"
                onClick={() => setCamera(true)}
              >
                Use camera
              </Button>
            )}
          </div>
          {camera && <CameraScanner onScan={take} onClose={() => setCamera(false)} />}

          <div aria-live="polite">
            {product && (
              <div className="reveal mt-4 rounded-[24px] bg-mist p-4">
                <div className="flex items-center gap-3.5">
                  {product.image ? (
                    <Image
                      src={product.image}
                      alt=""
                      width={64}
                      height={64}
                      className="size-16 shrink-0 rounded-[18px] object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden
                      className="grid size-16 shrink-0 place-items-center rounded-[18px] bg-surface"
                    >
                      <Barcode size={26} weight="duotone" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-bold">{product.name}</p>
                    <p className="text-[11px] text-muted">
                      {product.unit} · {product.category}
                    </p>
                  </div>
                  <Chip variant="accent" dot>
                    Found
                  </Chip>
                </div>
                <Facts
                  className="mt-2"
                  items={[
                    { label: 'SKU', value: product.sku ?? 'Store’s own product' },
                    { label: 'Selling price', value: formatINR(product.price) },
                    { label: 'Vendor', value: product.vendor },
                    {
                      label: 'In this store now',
                      value: item
                        ? `${formatNumber(item.onHand)} units, ${item.batches.length} ${item.batches.length === 1 ? 'batch' : 'batches'}`
                        : 'None yet',
                    },
                  ]}
                />
              </div>
            )}
            {isNew && (
              <p className="reveal mt-4 rounded-[18px] bg-mist px-4 py-3 text-xs leading-[18px]">
                This barcode is not in Clento’s catalogue. Fill in the product to add it as this
                store’s own.
              </p>
            )}
          </div>
          {isNew && (
            <div className="reveal mt-3 grid grid-cols-2 gap-3 @max-[480px]:grid-cols-1">
              <Field
                spacing="none"
                label="Product name"
                error={errors.name}
                className="col-span-2 @max-[480px]:col-span-1"
              >
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    autoComplete="off"
                    value={own.name}
                    onChange={setO('name')}
                  />
                )}
              </Field>
              <Field spacing="none" label="Sold as" error={errors.unit}>
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    autoComplete="off"
                    placeholder="Bottle, pack of 6"
                    value={own.unit}
                    onChange={setO('unit')}
                  />
                )}
              </Field>
              <Field spacing="none" label="Category" error={errors.category}>
                {(p) => (
                  <Select
                    {...p}
                    tone="card"
                    placeholder="Choose a category"
                    value={own.category}
                    onChange={setO('category')}
                    options={[...new Set(data.products.map((x) => x.category))]
                      .sort()
                      .map((c) => ({ value: c, label: c }))}
                  />
                )}
              </Field>
              <Field spacing="none" label="Selling price in rupees" error={errors.price}>
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    prefix="₹"
                    inputMode="decimal"
                    autoComplete="off"
                    value={own.price}
                    onChange={setO('price')}
                  />
                )}
              </Field>
              <Field spacing="none" label="Bought from">
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    autoComplete="off"
                    placeholder="Local supplier"
                    value={own.vendor}
                    onChange={setO('vendor')}
                  />
                )}
              </Field>
            </div>
          )}
        </FormSection>

        <div className="flex min-w-0 flex-col gap-[23px] phone:gap-3.5">
          <FormSection
            title="2. Batch on the pack"
            description="Filled in by the scan when the code on the pack holds them. A normal shop barcode does not."
          >
            <div className="grid grid-cols-2 gap-3 @max-[480px]:grid-cols-1">
              <Field spacing="none" label="Batch number" error={errors.batchNo}>
                {(p) => (
                  <Input
                    {...p}
                    ref={batchRef}
                    tone="card"
                    autoComplete="off"
                    placeholder="SC2608-D19"
                    value={batch.batchNo}
                    onChange={setB('batchNo')}
                  />
                )}
              </Field>
              <Field spacing="none" label="Quantity" error={errors.quantity}>
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    inputMode="numeric"
                    autoComplete="off"
                    suffix={<span className="text-muted">units</span>}
                    value={batch.quantity}
                    onChange={setB('quantity')}
                  />
                )}
              </Field>
              <Field spacing="none" label="Batch date" error={errors.madeOn}>
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    type="date"
                    value={batch.madeOn}
                    onChange={setB('madeOn')}
                  />
                )}
              </Field>
              <Field spacing="none" label="Expiry date" error={errors.expiresOn}>
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    type="date"
                    disabled={batch.noExpiry}
                    value={batch.noExpiry ? '' : batch.expiresOn}
                    onChange={setB('expiresOn')}
                  />
                )}
              </Field>
            </div>
            <div className="mt-3">
              <Checkbox
                label="Does not expire (brushes, mops, cloths)"
                checked={batch.noExpiry}
                onChange={(e) => {
                  const { checked } = e.currentTarget;
                  setBatch((b) => ({ ...b, noExpiry: checked }));
                }}
              />
            </div>
          </FormSection>

          {added.length > 0 && (
            <FormSection
              title="Added just now"
              action={<TextLink href={back}>See the store</TextLink>}
            >
              <ul>
                {added.map((b) => (
                  <li
                    key={b.id}
                    className="flex min-h-[43px] items-center justify-between gap-3 border-b border-line-soft py-1.5 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold">
                        {live.products.find((p) => p.id === b.productId)?.name}
                      </p>
                      <p className="text-[11px] text-muted">
                        {b.batchNo} ·{' '}
                        {b.expiresOn ? `expires ${formatDate(b.expiresOn)}` : 'does not expire'}
                      </p>
                    </div>
                    <span className="text-[13px] font-bold tabular-nums">
                      +{formatNumber(b.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </FormSection>
          )}
        </div>
      </div>
    </FormPage>
  );
}
