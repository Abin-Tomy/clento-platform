'use client';

import { useId, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus, X } from '@phosphor-icons/react/ssr';
import { CustomerPicker, useCustomerChoices } from '@/components/form/CustomerPicker';
import { FormSection } from '@/components/form/FormSection';
import { focusFirstError } from '@/components/form/focusFirstError';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { useOrderProducts } from '@/components/products/useOrderProducts';
import { useAccount } from '@/components/session/AccountProvider';
import {
  useLiveAvailability,
  useSession,
  useStockRequests,
} from '@/components/session/SessionProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import {
  MIN_ORDER_VALUE,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  canReturn,
  gstIn,
  nextOrderId,
  shortOfMinimum,
} from '@/lib/data/orderRules';
import { parseQuantity } from '@/lib/data/receiptRules';
import { formatINR, formatNumber } from '@/lib/format';
import type { PageMeta } from '@/config/pages';
import type { CustomerChoice } from '@/types/customer';
import type { NewOrder, OrderProduct, PaymentMethod, PaymentStatus } from '@/types/order';

interface LineDraft {
  key: number;
  productId: string;
  variantId: string;
  quantity: string;
}

type LineErrors = { product?: string; variant?: string; quantity?: string };
type Errors = Partial<Record<'customer' | 'address' | 'slot' | 'method' | 'lines', string>> & {
  line?: Record<number, LineErrors>;
};

/**
 * A new order is paid up front or invoiced (pending); it cannot be overdue yet. COD is always
 * pending: the cash comes at the door.
 */
const PAYMENTS: { value: PaymentStatus; label: string }[] = [
  { value: 'pending', label: 'Pending: invoice to pay' },
  { value: 'paid', label: 'Paid' },
];
const COD_PAYMENT = [{ value: 'pending', label: 'Pending: cash at the door' }];

const LINE_GRID =
  'grid grid-cols-[minmax(0,1fr)_96px_40px] items-start gap-3 @max-[480px]:grid-cols-[minmax(0,1fr)_112px_40px] @min-[640px]:grid-cols-[minmax(0,1fr)_120px_96px_88px_40px]';

/** ?items=prd-001:12,prd-004:3 as lines; one empty line without it. Unknown products are left out. */
function presetLines(items: string | null, products: OrderProduct[]): LineDraft[] {
  const wanted = (items ?? '').split(',').flatMap((item) => {
    const [productId, quantity = ''] = item.split(':');
    return products.some((p) => p.id === productId) && parseQuantity(quantity)
      ? [{ productId, variantId: '', quantity }]
      : [];
  });
  return (wanted.length > 0 ? wanted : [{ productId: '', variantId: '', quantity: '1' }]).map(
    (line, i) => ({ key: i + 1, ...line }),
  );
}

/**
 * Create order: customer and delivery address, product lines (variant where the product has
 * them, quantity; price and GST from the catalogue), delivery slot and payment. Totals follow
 * every change. Saved for the session only (SessionProvider): the order joins the Orders list
 * and figures to pack, and its units are reserved (committed) in the main warehouse. An order
 * below the minimum (MIN_ORDER_VALUE) is not created: a pop-up says how much is missing.
 * ?customer= and ?items= (a customer's suggestions) fill in the order, and ?request= names the
 * stock request it answers.
 */
export function OrderForm({
  meta,
  customers: storedCustomers,
  products: storedProducts,
  maxId,
}: {
  meta: PageMeta;
  customers: CustomerChoice[];
  products: OrderProduct[];
  /** The highest stored order number. */
  maxId: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { baseline, changes, addOrder, saveRequest } = useSession();
  const requests = useStockRequests();
  const { user } = useAccount();
  const availability = useLiveAvailability();
  const customers = useCustomerChoices(storedCustomers);
  const products = useOrderProducts(storedProducts);
  const formId = useId();

  const params = useSearchParams();
  const preset = customers.find((c) => c.id === params.get('customer'));
  // The stock request this order answers, while the order is for the customer who asked.
  const request = requests.find(
    (r) => r.id === params.get('request') && r.from === 'customer' && r.status === 'waiting',
  );
  const [customerId, setCustomerId] = useState(preset?.id ?? '');
  const [address, setAddress] = useState(preset?.address ?? preset?.sites[0]?.address ?? '');
  const [lines, setLines] = useState<LineDraft[]>(() => presetLines(params.get('items'), products));
  const [nextKey, setNextKey] = useState(lines.length + 1);
  const [slotId, setSlotId] = useState('');
  const [payment, setPayment] = useState<PaymentStatus>('pending');
  const [method, setMethod] = useState<PaymentMethod | ''>('');
  const [submitted, setSubmitted] = useState(false);
  /** The minimum order pop-up is open. */
  const [tooSmall, setTooSmall] = useState(false);

  const customer = customers.find((c) => c.id === customerId);
  const addresses = customer
    ? [
        ...new Set(
          [customer.address, ...customer.sites.map((s) => s.address)].filter((a): a is string =>
            Boolean(a),
          ),
        ),
      ]
    : [];
  const productById = new Map(products.map((p) => [p.id, p]));

  /** Price per unit and GST rate of a line, from the catalogue (or the chosen variant). */
  function priced(l: LineDraft) {
    const product = productById.get(l.productId);
    if (!product) return null;
    const variant = product.variants.find((v) => v.id === l.variantId);
    const quantity = parseQuantity(l.quantity) ?? 0;
    const price = variant?.price ?? product.price;
    const total = price * quantity;
    return { product, variant, quantity, price, total, gst: gstIn(total, product.gstRate) };
  }

  const pricedLines = lines.map(priced);
  const grandTotal = pricedLines.reduce((sum, p) => sum + (p?.total ?? 0), 0);
  const gstTotal = pricedLines.reduce((sum, p) => sum + (p?.gst ?? 0), 0);
  const units = pricedLines.reduce((sum, p) => sum + (p?.quantity ?? 0), 0);

  const short = shortOfMinimum(grandTotal);

  function addLine() {
    setLines((current) => [
      ...current,
      { key: nextKey, productId: '', variantId: '', quantity: '1' },
    ]);
    setNextKey((k) => k + 1);
  }

  function changeCustomer(id: string) {
    setCustomerId(id);
    const next = customers.find((c) => c.id === id);
    setAddress(next?.address ?? next?.sites[0]?.address ?? '');
  }

  function updateLine(key: number, patch: Partial<LineDraft>) {
    setLines((current) => current.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function validate(): Errors {
    const next: Errors = {};
    if (!customerId) next.customer = 'Choose the customer.';
    if (!address)
      next.address = customerId ? 'Choose the delivery address.' : 'Choose the customer first.';
    if (!slotId) next.slot = 'Choose a delivery slot.';
    if (!method) next.method = 'Choose how they pay.';
    if (lines.length === 0) next.lines = 'Add at least one item.';
    // Units asked for per product across lines, against what is available.
    const asked = new Map<string, number>();
    for (const l of lines)
      asked.set(l.productId, (asked.get(l.productId) ?? 0) + (parseQuantity(l.quantity) ?? 0));
    const line: NonNullable<Errors['line']> = {};
    const seen = new Set<string>();
    for (const l of lines) {
      const e: LineErrors = {};
      const product = productById.get(l.productId);
      const key = `${l.productId}/${l.variantId}`;
      if (!product) e.product = 'Choose a product.';
      else if (seen.has(key)) e.product = 'This item is already on the order.';
      seen.add(key);
      if (product && product.variants.length > 0 && !l.variantId)
        e.variant = `Choose the ${product.variantOption?.toLowerCase() ?? 'option'}.`;
      const quantity = parseQuantity(l.quantity);
      const available = availability.get(l.productId)?.available ?? 0;
      if (quantity === null) e.quantity = 'Enter a whole number, 1 or more.';
      else if (product && (asked.get(l.productId) ?? 0) > available)
        e.quantity =
          available <= 0
            ? 'Out of stock.'
            : `Only ${formatNumber(available)} available${lines.filter((x) => x.productId === l.productId).length > 1 ? ' across these lines' : ''}.`;
      if (e.product || e.variant || e.quantity) line[l.key] = e;
    }
    if (Object.keys(line).length > 0) next.line = line;
    return next;
  }

  const errors: Errors = submitted ? validate() : {};

  function save() {
    setSubmitted(true);
    if (Object.keys(validate()).length > 0 || !customer || !method) {
      toast({
        title: 'Check the order',
        description: 'Some fields need attention.',
        variant: 'error',
      });
      focusFirstError(formId);
      return;
    }
    if (shortOfMinimum(grandTotal) > 0) {
      setTooSmall(true);
      return;
    }
    const id = nextOrderId(maxId, changes.orders);
    const filled = pricedLines.filter((p) => p !== null);
    const order: NewOrder = {
      id,
      customerId: customer.id,
      date: baseline.today,
      time: baseline.now,
      status: 'to-pack',
      payment: method === 'cod' ? 'pending' : payment,
      method,
      items: lines.map((l) => ({
        productId: l.productId,
        quantity: parseQuantity(l.quantity) ?? 0,
        ...(l.variantId ? { variantId: l.variantId } : {}),
      })),
      customerName: customer.name,
      area: customer.area,
      deliveryAddress: address,
      slotId,
      total: grandTotal,
      haystack: [
        `#${id}`,
        customer.name,
        ...filled.flatMap((p) => [p.product.name, p.variant?.sku ?? p.product.sku]),
      ]
        .join('\n')
        .toLowerCase(),
    };
    const answers = request?.sourceId === customer.id ? request : undefined;
    if (answers) {
      const unitsOf = (productId: string) =>
        order.items
          .filter((i) => i.productId === productId)
          .reduce((sum, i) => sum + i.quantity, 0);
      saveRequest({
        ...answers,
        status: 'sent',
        answeredAt: `${baseline.today}T${baseline.now}`,
        answeredBy: user?.name ?? '',
        orderId: id,
        lines: answers.lines.map((l) => ({ ...l, sent: unitsOf(l.productId) })),
      });
    }
    addOrder(order);
    toast({
      title: `Order #${id} created`,
      description: `${answers ? `Answers ${answers.id}. ` : ''}${formatNumber(units)} ${units === 1 ? 'unit' : 'units'} reserved in the main warehouse. It is in To pack.`,
    });
    router.push('/orders');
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
              <Button variant="secondary" href="/orders">
                Cancel
              </Button>
              <Button type="submit" form={formId}>
                Create order
              </Button>
            </>
          }
        />
      }
    >
      <form
        id={formId}
        noValidate
        aria-label="Create order"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="@container mt-[3px]"
      >
        {request && request.sourceId === customerId && (
          <section
            aria-label="Stock request"
            className="mb-[23px] rounded-[22px] bg-frost px-5 py-4 text-[13px] phone:mb-3.5"
          >
            <p>
              <span className="font-bold">{request.id}</span>: {request.askedBy} asked for{' '}
              {request.lines.map((l) => `${formatNumber(l.quantity)} ${l.name}`).join(', ')}.
            </p>
            {request.note && <p className="mt-1 text-muted">They wrote: {request.note}</p>}
          </section>
        )}
        <div className="grid grid-cols-1 items-start gap-[23px] @min-[960px]:grid-cols-[minmax(0,400fr)_minmax(0,876fr)] phone:gap-3.5">
          <div className="grid grid-cols-1 gap-[23px] phone:gap-3.5">
            <FormSection title="Customer">
              <div className="grid grid-cols-1 gap-3">
                <CustomerPicker
                  customers={customers}
                  value={customerId}
                  onChange={changeCustomer}
                  error={errors.customer}
                />
                <Field spacing="none" label="Delivery address" error={errors.address}>
                  {(p) => (
                    <Select
                      {...p}
                      tone="card"
                      disabled={!customer}
                      value={address}
                      placeholder={customer ? 'Choose an address' : 'Choose the customer first'}
                      onChange={(e) => setAddress(e.target.value)}
                      options={addresses.map((a) => ({ value: a, label: a }))}
                    />
                  )}
                </Field>
              </div>
            </FormSection>
            <FormSection title="Delivery and payment">
              <div className="grid grid-cols-1 gap-3">
                <Field spacing="none" label="Delivery slot" error={errors.slot}>
                  {(p) => (
                    <Select
                      {...p}
                      tone="card"
                      value={slotId}
                      placeholder="Choose a slot"
                      onChange={(e) => setSlotId(e.target.value)}
                      options={baseline.slots.map((s) => ({ value: s.id, label: s.label }))}
                    />
                  )}
                </Field>
                <Field
                  spacing="none"
                  label="Payment type"
                  error={errors.method}
                  hint={
                    method === ''
                      ? undefined
                      : canReturn(method)
                        ? 'This order can be returned.'
                        : 'This order cannot be returned. Only UPI orders can.'
                  }
                >
                  {(p) => (
                    <Select
                      {...p}
                      tone="card"
                      value={method}
                      placeholder="Choose how they pay"
                      onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                      options={PAYMENT_METHODS.map((m) => ({
                        value: m,
                        label: m === 'cod' ? 'COD: cash on delivery' : PAYMENT_METHOD_LABELS[m],
                      }))}
                    />
                  )}
                </Field>
                <Field spacing="none" label="Payment status">
                  {(p) => (
                    <Select
                      {...p}
                      tone="card"
                      disabled={method === 'cod'}
                      value={method === 'cod' ? 'pending' : payment}
                      onChange={(e) => setPayment(e.target.value as PaymentStatus)}
                      options={method === 'cod' ? COD_PAYMENT : PAYMENTS}
                    />
                  )}
                </Field>
              </div>
            </FormSection>
          </div>

          <FormSection
            title="Items"
            description="Prices and GST come from the catalogue. Prices include GST."
            action={
              <Button variant="ghost" size="sm" onClick={addLine}>
                <Plus size={14} weight="bold" aria-hidden />
                Add item
              </Button>
            }
          >
            {/* Narrow: the product takes its own line and each field shows its own label. */}
            <div
              aria-hidden
              className={`mb-1.5 text-xs font-semibold @max-[480px]:hidden ${LINE_GRID}`}
            >
              <span>Product</span>
              <span className="hidden @min-[640px]:block">Variant</span>
              <span>Quantity</span>
              <span className="hidden text-right @min-[640px]:block">Line total</span>
            </div>
            <ul className="grid gap-3">
              {lines.map((l, index) => {
                const e = errors.line?.[l.key];
                const p = pricedLines[index];
                const product = p?.product;
                const available = availability.get(l.productId)?.available;
                return (
                  <li
                    key={l.key}
                    className={cn(
                      LINE_GRID,
                      '@max-[480px]:[&>div>label]:not-sr-only',
                      index > 0 && 'reveal',
                    )}
                  >
                    <Field
                      spacing="none"
                      label={`Product, item ${index + 1}`}
                      hideLabel
                      hint={
                        product
                          ? `${formatINR(p.price)} each · GST ${product.gstRate}% · ${formatNumber(Math.max(0, available ?? 0))} available`
                          : undefined
                      }
                      error={e?.product}
                      className="@max-[480px]:col-span-3"
                    >
                      {(fp) => (
                        <Select
                          {...fp}
                          tone="card"
                          value={l.productId}
                          placeholder="Choose a product"
                          onChange={(ev) =>
                            updateLine(l.key, { productId: ev.target.value, variantId: '' })
                          }
                          options={products.map((x) => ({
                            value: x.id,
                            label: `${x.name} · ${x.sku}`,
                          }))}
                        />
                      )}
                    </Field>
                    <Field
                      spacing="none"
                      label={`${product?.variantOption ?? 'Variant'}, item ${index + 1}`}
                      hideLabel
                      error={e?.variant}
                      className="col-span-3 row-start-2 @max-[480px]:col-span-1 @max-[300px]:col-span-3 @min-[640px]:col-span-1 @min-[640px]:row-start-auto"
                    >
                      {(fp) => (
                        <Select
                          {...fp}
                          tone="card"
                          disabled={!product || product.variants.length === 0}
                          value={l.variantId}
                          placeholder={
                            product && product.variants.length > 0
                              ? (product.variantOption ?? 'Variant')
                              : 'No variants'
                          }
                          onChange={(ev) => updateLine(l.key, { variantId: ev.target.value })}
                          options={(product?.variants ?? []).map((v) => ({
                            value: v.id,
                            label: `${v.value} · ${formatINR(v.price)}`,
                          }))}
                        />
                      )}
                    </Field>
                    <Field
                      spacing="none"
                      label={`Quantity, item ${index + 1}`}
                      hideLabel
                      error={e?.quantity}
                    >
                      {(fp) => (
                        <Input
                          {...fp}
                          tone="card"
                          inputMode="numeric"
                          autoComplete="off"
                          value={l.quantity}
                          onChange={(ev) => updateLine(l.key, { quantity: ev.target.value })}
                        />
                      )}
                    </Field>
                    <p className="hidden h-10 items-center justify-end text-[13px] font-semibold tabular-nums @min-[640px]:flex">
                      <span className="sr-only">Line total, item {index + 1}: </span>
                      {formatINR(p?.total ?? 0)}
                    </p>
                    <IconButton
                      icon={X}
                      weight="bold"
                      size="md"
                      className="@max-[480px]:mt-[22px]"
                      aria-label={`Remove item ${index + 1}`}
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

            <dl
              aria-live="polite"
              className="mt-[18px] ml-auto grid max-w-[320px] grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 border-t border-line-soft pt-3 text-[13px] tabular-nums"
            >
              <dt className="text-muted">
                {formatNumber(units)} {units === 1 ? 'unit' : 'units'}, before GST
              </dt>
              <dd className="text-right">{formatINR(grandTotal - gstTotal)}</dd>
              <dt className="text-muted">GST</dt>
              <dd className="text-right">{formatINR(gstTotal)}</dd>
              <dt className="font-semibold">Grand total</dt>
              <dd className="text-right text-[17px] font-bold">{formatINR(grandTotal)}</dd>
            </dl>
            {/* The minimum order, while the items do not reach it. */}
            {short > 0 && (
              <div className="mt-3 ml-auto max-w-[320px] rounded-[18px] bg-mist px-4 py-3">
                <p className="text-xs leading-[18px]" aria-live="polite">
                  {grandTotal > 0 && (
                    <span className="font-semibold">Add {formatINR(short)} more. </span>
                  )}
                  The minimum order is {formatINR(MIN_ORDER_VALUE)}.
                </p>
                <ProgressBar
                  className="mt-2"
                  tone="sky"
                  value={(grandTotal / MIN_ORDER_VALUE) * 100}
                  aria-label={`${formatINR(grandTotal)} of the ${formatINR(MIN_ORDER_VALUE)} minimum order`}
                />
              </div>
            )}
          </FormSection>
        </div>
      </form>
      <Modal
        open={tooSmall}
        onClose={() => setTooSmall(false)}
        maxWidth={420}
        title={`The minimum order is ${formatINR(MIN_ORDER_VALUE)}`}
        description={`This order comes to ${formatINR(grandTotal)}. Add ${formatINR(short)} more to create it.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setTooSmall(false)}>
              Change quantities
            </Button>
            <Button
              onClick={() => {
                setTooSmall(false);
                addLine();
              }}
            >
              <Plus size={16} weight="bold" aria-hidden />
              Add an item
            </Button>
          </>
        }
      >
        <ProgressBar
          tone="sky"
          value={(grandTotal / MIN_ORDER_VALUE) * 100}
          aria-label={`${formatINR(grandTotal)} of ${formatINR(MIN_ORDER_VALUE)}`}
        />
      </Modal>
    </PageFrame>
  );
}
