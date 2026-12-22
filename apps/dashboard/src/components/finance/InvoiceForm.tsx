'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X } from '@phosphor-icons/react/ssr';
import { CustomerPicker, useCustomerChoices } from '@/components/form/CustomerPicker';
import { FormPage } from '@/components/form/FormPage';
import { FormSection } from '@/components/form/FormSection';
import { focusFirstError } from '@/components/form/focusFirstError';
import { useSession } from '@/components/session/SessionProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import { invoiceTotals, lineAmounts, nextDraftNumber } from '@/lib/data/invoiceRules';
import { parseQuantity } from '@/lib/data/receiptRules';
import { isIsoDate, shiftDays } from '@/lib/dates';
import { formatINR } from '@/lib/format';
import type { PageMeta } from '@/config/pages';
import type { CustomerChoice } from '@/types/customer';
import type { Invoice } from '@/types/finance';

interface LineDraft {
  key: number;
  description: string;
  quantity: string;
  rate: string;
  gstRate: string;
}

type LineErrors = { description?: string; quantity?: string; rate?: string };
type Errors = Partial<Record<'customer' | 'date' | 'due', string>> & {
  line?: Record<number, LineErrors>;
};

const GST_RATES = ['0', '5', '12', '18', '28'];
/** Cleaning services are at 18%. */
const DEFAULT_GST = '18';

const LINE_GRID =
  'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_84px_40px] items-start gap-3 @min-[760px]:grid-cols-[minmax(0,1fr)_72px_116px_84px_92px_40px]';

const emptyLine = (key: number): LineDraft => ({
  key,
  description: '',
  quantity: '1',
  rate: '',
  gstRate: DEFAULT_GST,
});

/**
 * Create invoice: customer, dates and lines, for work that did not come from an order (orders
 * are invoiced on their own). It saves a draft: the invoice number format is not agreed yet
 * (decision 6), so nothing here issues or sends an invoice, and drafts count in no figure.
 */
export function InvoiceForm({
  meta,
  customers: storedCustomers,
  termsDays,
}: {
  meta: PageMeta;
  customers: CustomerChoice[];
  termsDays: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { baseline, changes, addInvoice } = useSession();
  const customers = useCustomerChoices(storedCustomers);
  const formId = useId();

  const [customerId, setCustomerId] = useState('');
  const [date, setDate] = useState(baseline.today);
  const [due, setDue] = useState(shiftDays(baseline.today, termsDays));
  // The due date follows the invoice date until it is changed by hand.
  const [dueTouched, setDueTouched] = useState(false);
  const [lines, setLines] = useState<LineDraft[]>([emptyLine(1)]);
  const [nextKey, setNextKey] = useState(2);
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const customer = customers.find((c) => c.id === customerId);
  const parsed = lines.map((l) => ({
    description: l.description.trim(),
    quantity: parseQuantity(l.quantity) ?? 0,
    rate: parseQuantity(l.rate) ?? 0,
    gstRate: Number(l.gstRate),
  }));
  const totals = invoiceTotals(parsed);

  function changeDate(value: string) {
    setDate(value);
    if (!dueTouched && isIsoDate(value)) setDue(shiftDays(value, termsDays));
  }

  function updateLine(key: number, patch: Partial<LineDraft>) {
    setLines((current) => current.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function addLine() {
    setLines((current) => [...current, emptyLine(nextKey)]);
    setNextKey((k) => k + 1);
  }

  function validate(): Errors {
    const next: Errors = {};
    if (!customerId) next.customer = 'Choose the customer.';
    if (!isIsoDate(date)) next.date = 'Enter the invoice date.';
    if (!isIsoDate(due)) next.due = 'Enter the due date.';
    else if (isIsoDate(date) && due < date) next.due = 'The due date is before the invoice date.';
    const line: NonNullable<Errors['line']> = {};
    for (const l of lines) {
      const e: LineErrors = {};
      if (!l.description.trim()) e.description = 'Say what it is for.';
      if (parseQuantity(l.quantity) === null) e.quantity = '1 or more.';
      if (parseQuantity(l.rate) === null) e.rate = 'Whole rupees, ₹1 or more.';
      if (e.description || e.quantity || e.rate) line[l.key] = e;
    }
    if (Object.keys(line).length > 0) next.line = line;
    return next;
  }

  const errors: Errors = submitted ? validate() : {};

  function save() {
    setSubmitted(true);
    if (Object.keys(validate()).length > 0 || !customer) {
      toast({
        title: 'Check the invoice',
        description: 'Some fields need attention.',
        variant: 'error',
      });
      focusFirstError(formId);
      return;
    }
    const invoice: Invoice = {
      number: nextDraftNumber(changes.invoices),
      orderId: null,
      customerId: customer.id,
      customerName: customer.name,
      amount: totals.total,
      issuedDate: date,
      issuedTime: baseline.now,
      dueDate: due,
      status: 'draft',
      lines: parsed,
      notes: notes.trim() || undefined,
    };
    addInvoice(invoice);
    toast({
      title: `${invoice.number} saved`,
      description: `${customer.name}, ${formatINR(invoice.amount)}.`,
    });
    router.push('/finance/invoices?status=draft');
  }

  return (
    <FormPage
      meta={meta}
      formId={formId}
      cancelHref="/finance"
      submitLabel="Save as draft"
      onSubmit={save}
    >
      <div className="grid items-start gap-[23px] @min-[960px]:grid-cols-[minmax(0,400fr)_minmax(0,876fr)] phone:gap-3.5">
        <div className="grid gap-[23px] phone:gap-3.5">
          <FormSection title="Customer and dates">
            <div className="grid gap-3">
              <CustomerPicker
                customers={customers}
                value={customerId}
                onChange={setCustomerId}
                error={errors.customer}
              />
              {/* One under the other when the card is too narrow to show both dates in full. */}
              <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
                <Field spacing="none" label="Invoice date" error={errors.date}>
                  {(p) => (
                    <Input
                      {...p}
                      tone="card"
                      type="date"
                      value={date}
                      onChange={(e) => changeDate(e.target.value)}
                    />
                  )}
                </Field>
                <Field spacing="none" label="Due date" error={errors.due}>
                  {(p) => (
                    <Input
                      {...p}
                      tone="card"
                      type="date"
                      min={date}
                      value={due}
                      onChange={(e) => {
                        setDue(e.target.value);
                        setDueTouched(true);
                      }}
                    />
                  )}
                </Field>
              </div>
              <p className="text-[11px] text-muted">
                Payment is due {termsDays} days after the date.
              </p>
            </div>
          </FormSection>
          <FormSection title="Notes (optional)">
            <Field spacing="none" hideLabel label="Notes" hint="Printed under the lines.">
              {(p) => (
                <Textarea
                  {...p}
                  tone="card"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              )}
            </Field>
          </FormSection>
        </div>

        <FormSection
          title="Lines"
          description="Rates are before GST. Orders are invoiced on their own, so this is for everything else."
          action={
            <Button variant="ghost" size="sm" onClick={addLine}>
              <Plus size={14} weight="bold" aria-hidden />
              Add line
            </Button>
          }
        >
          <ul className="grid gap-3">
            {lines.map((l, index) => {
              const e = errors.line?.[l.key];
              const n = index + 1;
              const first = index === 0;
              return (
                <li key={l.key} className={cn(LINE_GRID, !first && 'reveal')}>
                  <Field
                    spacing="none"
                    label={first ? 'Description' : `Description, line ${n}`}
                    hideLabel={!first}
                    error={e?.description}
                    className="col-span-4 @min-[760px]:col-span-1"
                  >
                    {(p) => (
                      <Input
                        {...p}
                        tone="card"
                        autoComplete="off"
                        placeholder="e.g. Facade cleaning, Tower A"
                        value={l.description}
                        onChange={(ev) => updateLine(l.key, { description: ev.target.value })}
                      />
                    )}
                  </Field>
                  <Field
                    spacing="none"
                    label={first ? 'Quantity' : `Quantity, line ${n}`}
                    hideLabel={!first}
                    error={e?.quantity}
                  >
                    {(p) => (
                      <Input
                        {...p}
                        tone="card"
                        inputMode="numeric"
                        autoComplete="off"
                        value={l.quantity}
                        onChange={(ev) => updateLine(l.key, { quantity: ev.target.value })}
                      />
                    )}
                  </Field>
                  <Field
                    spacing="none"
                    label={first ? 'Rate' : `Rate, line ${n}`}
                    hideLabel={!first}
                    error={e?.rate}
                  >
                    {(p) => (
                      <Input
                        {...p}
                        tone="card"
                        prefix="₹"
                        inputMode="numeric"
                        autoComplete="off"
                        value={l.rate}
                        onChange={(ev) => updateLine(l.key, { rate: ev.target.value })}
                      />
                    )}
                  </Field>
                  <Field spacing="none" label={first ? 'GST' : `GST, line ${n}`} hideLabel={!first}>
                    {(p) => (
                      <Select
                        {...p}
                        tone="card"
                        value={l.gstRate}
                        onChange={(ev) => updateLine(l.key, { gstRate: ev.target.value })}
                        options={GST_RATES.map((r) => ({ value: r, label: `${r}%` }))}
                      />
                    )}
                  </Field>
                  {/* The first line has its labels above: 22px down to the controls' row. */}
                  <p
                    className={cn(
                      'hidden h-[38px] items-center justify-end text-[13px] font-semibold tabular-nums @min-[760px]:flex',
                      first && 'mt-[22px]',
                    )}
                  >
                    <span className="sr-only">Total, line {n}: </span>
                    {formatINR(lineAmounts(parsed[index]).total)}
                  </p>
                  <IconButton
                    icon={X}
                    weight="bold"
                    aria-label={`Remove line ${n}`}
                    className={cn(first && 'mt-[22px]')}
                    disabled={lines.length === 1}
                    onClick={() => setLines((current) => current.filter((x) => x.key !== l.key))}
                  />
                </li>
              );
            })}
          </ul>

          <dl
            aria-live="polite"
            className="mt-[18px] ml-auto grid max-w-[320px] grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 border-t border-line-soft pt-3 text-[13px] tabular-nums"
          >
            <dt className="text-muted">Before GST</dt>
            <dd className="text-right">{formatINR(totals.net)}</dd>
            <dt className="text-muted">GST</dt>
            <dd className="text-right">{formatINR(totals.gst)}</dd>
            <dt className="font-semibold">Total</dt>
            <dd className="text-right text-[17px] font-bold">{formatINR(totals.total)}</dd>
          </dl>
        </FormSection>
      </div>
    </FormPage>
  );
}
