'use client';

import { useId, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus, X } from '@phosphor-icons/react/ssr';
import { focusFirstError } from '@/components/form/focusFirstError';
import { FormSection } from '@/components/form/FormSection';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { useAccount } from '@/components/session/AccountProvider';
import { useSession } from '@/components/session/SessionProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { useVendors } from '@/components/vendors/useVendors';
import { cn } from '@/lib/cn';
import { nextReceiptId, parseQuantity, unitsOf } from '@/lib/data/receiptRules';
import { formatNumber } from '@/lib/format';
import type { PageMeta } from '@/config/pages';
import type { LocationId } from '@/types/inventory';
import type { GoodsReceipt, ReceiptStatus } from '@/types/receipt';
import type { VendorsData } from '@/types/vendor';

interface LineDraft {
  key: number;
  productId: string;
  quantity: string;
}

type Errors = Partial<Record<'supplier' | 'reference' | 'date' | 'lines', string>> & {
  line?: Record<number, { product?: string; quantity?: string }>;
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Record receipt: who the stock came from, their invoice or challan number, the date, where it
 * went, and one line per product. Save draft keeps it on the list to receive later; Receive
 * stock adds the units to Inventory's on-hand stock at that location. Both last for the session
 * only (SessionProvider). ?product= and ?location= (Inventory's Receive stock) start the form
 * with that product, its supplier and the location.
 */
export function ReceiptForm({ meta, data }: { meta: PageMeta; data: VendorsData }) {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const { saveReceipt } = useSession();
  const { user } = useAccount();
  const { receipts, vendors, products, productById } = useVendors(data);
  const formId = useId();

  const preset = productById.get(params.get('product') ?? '');
  const presetLocation = data.locations.find((l) => l.id === params.get('location'))?.id;

  const [supplierId, setSupplierId] = useState(preset?.vendorId ?? params.get('vendor') ?? '');
  const [reference, setReference] = useState('');
  const [date, setDate] = useState(data.today);
  const [location, setLocation] = useState<LocationId>(presetLocation ?? 'main');
  const [lines, setLines] = useState<LineDraft[]>([
    { key: 1, productId: preset?.id ?? '', quantity: '' },
  ]);
  const [nextKey, setNextKey] = useState(2);
  // Errors show once a save was tried, then follow every edit.
  const [submitted, setSubmitted] = useState(false);

  const supplierProducts = products.filter((p) => p.vendorId === supplierId);
  const units = unitsOf(
    lines.map((l) => ({ productId: l.productId, quantity: parseQuantity(l.quantity) ?? 0 })),
  );

  function changeSupplier(id: string) {
    setSupplierId(id);
    // Lines must be the supplier's products: keep the ones that still are.
    setLines((current) =>
      current.map((l) =>
        productById.get(l.productId)?.vendorId === id ? l : { ...l, productId: '' },
      ),
    );
  }

  function updateLine(key: number, patch: Partial<LineDraft>) {
    setLines((current) => current.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function validate(): Errors {
    const next: Errors = {};
    if (!supplierId) next.supplier = 'Choose the vendor.';
    if (!reference.trim()) next.reference = 'Enter the invoice or challan number.';
    if (!DATE.test(date)) next.date = 'Enter the date as YYYY-MM-DD.';
    const line: NonNullable<Errors['line']> = {};
    const seen = new Set<string>();
    for (const l of lines) {
      const e: { product?: string; quantity?: string } = {};
      if (!l.productId) e.product = 'Choose a product.';
      else if (seen.has(l.productId)) e.product = 'This product is already on the receipt.';
      seen.add(l.productId);
      if (parseQuantity(l.quantity) === null) e.quantity = 'Enter a whole number above 0.';
      if (e.product || e.quantity) line[l.key] = e;
    }
    if (lines.length === 0) next.lines = 'Add at least one line.';
    if (Object.keys(line).length > 0) next.line = line;
    return next;
  }

  const errors: Errors = submitted ? validate() : {};

  function save(status: ReceiptStatus) {
    setSubmitted(true);
    if (Object.keys(validate()).length > 0) {
      toast({
        title: 'Check the receipt',
        description: 'Some fields need attention.',
        variant: 'error',
      });
      focusFirstError(formId);
      return;
    }
    const receiptLines = lines.map((l) => ({
      productId: l.productId,
      quantity: parseQuantity(l.quantity) ?? 0,
    }));
    const receipt: GoodsReceipt = {
      id: nextReceiptId(receipts),
      supplierId,
      supplierName: vendors.find((s) => s.id === supplierId)?.name ?? '',
      date,
      reference: reference.trim(),
      location,
      receivedBy: status === 'received' ? (user?.name ?? null) : null,
      status,
      lines: receiptLines,
      units: unitsOf(receiptLines),
    };
    saveReceipt(receipt);
    const where = data.locations.find((l) => l.id === location)?.short ?? location;
    toast({
      title: status === 'received' ? `${receipt.id} received` : `${receipt.id} saved as a draft`,
      description:
        status === 'received'
          ? `${formatNumber(receipt.units)} units added to ${where}.`
          : 'Receive it from the list when the goods arrive.',
    });
    router.push(`/vendors?tab=received&r=${receipt.id}`);
  }

  return (
    <PageFrame
      scroll="page"
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          phoneActions="bar"
          actions={
            <>
              <Button variant="secondary" href="/vendors?tab=received">
                Cancel
              </Button>
              <Button variant="secondary" onClick={() => save('draft')}>
                Save draft
              </Button>
              <Button type="submit" form={formId}>
                Receive stock
              </Button>
            </>
          }
        />
      }
    >
      <form
        id={formId}
        noValidate
        aria-label="Record receipt"
        onSubmit={(event) => {
          event.preventDefault();
          save('received');
        }}
        className="@container mt-[3px]"
      >
        <div className="grid items-start gap-[23px] @min-[900px]:grid-cols-[minmax(0,420fr)_minmax(0,856fr)] phone:gap-3.5">
          <FormSection title="Receipt">
            <div className="grid gap-3">
              <Field spacing="none" label="Vendor" error={errors.supplier}>
                {(p) => (
                  <Select
                    {...p}
                    tone="card"
                    value={supplierId}
                    placeholder="Choose a vendor"
                    onChange={(e) => changeSupplier(e.target.value)}
                    options={vendors.map((s) => ({ value: s.id, label: s.name }))}
                  />
                )}
              </Field>
              <Field spacing="none" label="Reference" error={errors.reference}>
                {(p) => (
                  <Input
                    {...p}
                    tone="card"
                    autoComplete="off"
                    placeholder="Invoice or challan number"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                  />
                )}
              </Field>
              <div className="grid grid-cols-1 gap-3">
                <Field spacing="none" label="Date" error={errors.date}>
                  {(p) => (
                    <Input
                      {...p}
                      tone="card"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  )}
                </Field>
                <Field spacing="none" label="Warehouse location">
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
              </div>
            </div>
          </FormSection>

          <FormSection
            title="Lines"
            description={
              supplierId
                ? `${formatNumber(lines.length)} ${lines.length === 1 ? 'line' : 'lines'} · ${formatNumber(units)} ${units === 1 ? 'unit' : 'units'} received`
                : 'Choose the vendor first: lines list their products.'
            }
            action={
              <Button
                variant="ghost"
                size="sm"
                disabled={!supplierId}
                onClick={() => {
                  setLines((current) => [
                    ...current,
                    { key: nextKey, productId: '', quantity: '' },
                  ]);
                  setNextKey((k) => k + 1);
                }}
              >
                <Plus size={14} weight="bold" aria-hidden />
                Add line
              </Button>
            }
          >
            <div
              aria-hidden
              className="mb-1.5 grid grid-cols-[minmax(0,1fr)_120px_40px] gap-3 text-xs font-semibold @max-[480px]:hidden"
            >
              <span>Product</span>
              <span>Quantity received</span>
            </div>
            <ul className="grid gap-3">
              {lines.map((l, index) => {
                const lineErrors = errors.line?.[l.key];
                const unit = productById.get(l.productId)?.unit;
                return (
                  <li
                    key={l.key}
                    className={cn(
                      'grid grid-cols-[minmax(0,1fr)_120px_40px] items-start gap-3',
                      // Narrow: the product takes its own line and each field shows its own label.
                      '@max-[480px]:grid-cols-[minmax(0,1fr)_40px] @max-[480px]:[&>div>label]:not-sr-only',
                      index > 0 && 'reveal',
                    )}
                  >
                    <Field
                      spacing="none"
                      label={`Product, line ${index + 1}`}
                      hideLabel
                      error={lineErrors?.product}
                      className="@max-[480px]:col-span-2"
                    >
                      {(p) => (
                        <Select
                          {...p}
                          tone="card"
                          disabled={!supplierId}
                          value={l.productId}
                          placeholder="Choose a product"
                          onChange={(e) => updateLine(l.key, { productId: e.target.value })}
                          options={supplierProducts.map((product) => ({
                            value: product.id,
                            label: `${product.name} · ${product.sku}`,
                          }))}
                        />
                      )}
                    </Field>
                    <Field
                      spacing="none"
                      label={`Quantity received, line ${index + 1}`}
                      hideLabel
                      error={lineErrors?.quantity}
                    >
                      {(p) => (
                        <Input
                          {...p}
                          tone="card"
                          inputMode="numeric"
                          autoComplete="off"
                          suffix={unit}
                          value={l.quantity}
                          onChange={(e) => updateLine(l.key, { quantity: e.target.value })}
                        />
                      )}
                    </Field>
                    <IconButton
                      icon={X}
                      weight="bold"
                      size="md"
                      className="@max-[480px]:mt-[22px]"
                      aria-label={`Remove line ${index + 1}`}
                      disabled={lines.length === 1}
                      onClick={() => setLines((current) => current.filter((x) => x.key !== l.key))}
                    />
                  </li>
                );
              })}
            </ul>
            {errors.lines && (
              <p className="reveal mt-2 text-[11px] text-status-red">{errors.lines}</p>
            )}
          </FormSection>
        </div>
      </form>
    </PageFrame>
  );
}
