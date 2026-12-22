'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChoiceGroup } from '@/components/form/ChoiceGroup';
import { CustomerPicker, useCustomerChoices } from '@/components/form/CustomerPicker';
import { FormPage } from '@/components/form/FormPage';
import { FormSection } from '@/components/form/FormSection';
import { focusFirstError } from '@/components/form/focusFirstError';
import { useSession } from '@/components/session/SessionProvider';
import { Checkbox } from '@/components/ui/Checkbox';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { BOOKING_SERVICE_LABELS } from '@/lib/data/bookingRules';
import {
  contractStatus,
  contractTerms,
  nextContractId,
  overlappingContract,
  siteMonthly,
} from '@/lib/data/contractRules';
import { endOfYearTerm, isIsoDate } from '@/lib/dates';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import type { PageMeta } from '@/config/pages';
import type { ContractRow } from '@/types/contract';
import type { CustomerChoice } from '@/types/customer';
import { STATUS_CHIP } from './ContractTable';
import { contractHref, useLiveContracts } from './ContractsView';

type Errors = Partial<Record<'customer' | 'sites' | 'start' | 'end', string>>;

/**
 * New contract: the customer, the sites it covers and its term. The scope and the monthly value
 * follow from the sites (service and crew size), and the status from the dates, so neither is
 * typed. A site can be under one contract at a time. Saved for the session only
 * (SessionProvider): it joins the Contracts list and figures.
 */
export function ContractForm({
  meta,
  customers: storedCustomers,
  contracts,
}: {
  meta: PageMeta;
  customers: CustomerChoice[];
  contracts: ContractRow[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { baseline, addContract } = useSession();
  const customers = useCustomerChoices(storedCustomers);
  const rows = useLiveContracts(contracts);
  const formId = useId();

  const [customerId, setCustomerId] = useState('');
  const [siteIds, setSiteIds] = useState<string[]>([]);
  const [start, setStart] = useState(baseline.today);
  const [end, setEnd] = useState(endOfYearTerm(baseline.today));
  // The end follows the start (one year) until it is changed by hand.
  const [endTouched, setEndTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const customer = customers.find((c) => c.id === customerId);
  const chosen = customer?.sites.filter((s) => siteIds.includes(s.id)) ?? [];
  const terms = chosen.length > 0 ? contractTerms(chosen) : null;
  const datesOk = isIsoDate(start) && isIsoDate(end) && end > start;
  const status = datesOk ? contractStatus({ start, end }, baseline.today) : null;

  function changeCustomer(id: string) {
    setCustomerId(id);
    const sites = customers.find((c) => c.id === id)?.sites ?? [];
    setSiteIds(sites.length === 1 ? [sites[0].id] : []);
  }

  function changeStart(value: string) {
    setStart(value);
    if (!endTouched && isIsoDate(value)) setEnd(endOfYearTerm(value));
  }

  function validate(): Errors {
    const next: Errors = {};
    if (!customerId) next.customer = 'Choose the customer.';
    if (!isIsoDate(start)) next.start = 'Enter the start date.';
    if (!isIsoDate(end)) next.end = 'Enter the end date.';
    else if (isIsoDate(start) && end <= start) next.end = 'The end must be after the start.';
    else if (end < baseline.today) next.end = 'The contract would already have ended.';
    if (siteIds.length === 0)
      next.sites = customerId ? 'Choose at least one site.' : 'Choose the customer first.';
    else if (datesOk)
      for (const site of chosen) {
        const other = overlappingContract(rows, site.id, start, end);
        if (!other) continue;
        next.sites = `${site.label} is under ${other.id} until ${formatDate(other.end)}. Start after that, or leave the site out.`;
        break;
      }
    return next;
  }

  const errors: Errors = submitted ? validate() : {};

  function save() {
    setSubmitted(true);
    if (Object.keys(validate()).length > 0 || !customer || !terms || !status) {
      toast({
        title: 'Check the contract',
        description: 'Some fields need attention.',
        variant: 'error',
      });
      focusFirstError(formId);
      return;
    }
    const contract: ContractRow = {
      id: nextContractId(rows.map((r) => r.id)),
      customerId: customer.id,
      customerName: customer.name,
      siteIds,
      start,
      end,
      status,
      ...terms,
    };
    addContract(contract);
    toast({
      title: `Contract ${contract.id} created`,
      description:
        status === 'draft'
          ? `In Draft until it starts on ${formatDate(start)}.`
          : `${customer.name}, ${formatINR(contract.monthly)} a month.`,
    });
    router.push(contractHref([...rows, contract], contract));
  }

  return (
    <FormPage
      meta={meta}
      formId={formId}
      cancelHref="/contracts"
      submitLabel="Create contract"
      onSubmit={save}
    >
      <div className="grid items-start gap-[23px] @min-[900px]:grid-cols-2 phone:gap-3.5">
        <FormSection title="Customer and sites">
          <div className="grid gap-3">
            <CustomerPicker
              customers={customers}
              value={customerId}
              onChange={changeCustomer}
              error={errors.customer}
            />
            <ChoiceGroup label="Sites covered" error={errors.sites}>
              {(p) =>
                customer ? (
                  <ul className="grid">
                    {customer.sites.map((s) => (
                      <li key={s.id} className="border-b border-line-soft last:border-b-0">
                        <Checkbox
                          {...p}
                          className="flex w-full py-2.5"
                          checked={siteIds.includes(s.id)}
                          onChange={(e) =>
                            setSiteIds((ids) =>
                              e.target.checked ? [...ids, s.id] : ids.filter((id) => id !== s.id),
                            )
                          }
                          label={
                            <span className="flex min-w-0 flex-1 items-center gap-3">
                              <span className="min-w-0 flex-1">
                                <span className="block font-semibold">{s.label}</span>
                                <span className="block text-[11px] text-muted">
                                  {BOOKING_SERVICE_LABELS[s.service]}, {formatNumber(s.staff)} staff
                                </span>
                              </span>
                              <span className="tabular-nums">{formatINR(siteMonthly(s))}</span>
                            </span>
                          }
                        />
                      </li>
                    ))}
                    {customer.sites.length === 0 && (
                      <li className="py-2 text-[13px] text-muted">
                        {customer.name} has no service sites, so there is nothing to cover.
                      </li>
                    )}
                  </ul>
                ) : (
                  <p className="text-[13px] text-muted">Show once a customer is chosen.</p>
                )
              }
            </ChoiceGroup>
          </div>
        </FormSection>

        <FormSection title="Term and value">
          <div className="grid gap-3 @min-[560px]:grid-cols-2">
            <Field spacing="none" label="Starts" error={errors.start}>
              {(p) => (
                <Input
                  {...p}
                  tone="card"
                  type="date"
                  value={start}
                  onChange={(e) => changeStart(e.target.value)}
                />
              )}
            </Field>
            <Field spacing="none" label="Ends" hint="The last day covered" error={errors.end}>
              {(p) => (
                <Input
                  {...p}
                  tone="card"
                  type="date"
                  min={start}
                  value={end}
                  onChange={(e) => {
                    setEnd(e.target.value);
                    setEndTouched(true);
                  }}
                />
              )}
            </Field>
          </div>
          <dl
            aria-live="polite"
            className="mt-[18px] grid grid-cols-[96px_minmax(0,1fr)] items-center gap-y-2.5 border-t border-line-soft pt-[14px] text-[13px]"
          >
            <dt className="text-muted">Scope</dt>
            <dd>{terms?.scope ?? 'Follows from the sites'}</dd>
            <dt className="text-muted">Status</dt>
            <dd>
              {status ? (
                <Chip dot variant={STATUS_CHIP[status].variant}>
                  {STATUS_CHIP[status].label}
                </Chip>
              ) : (
                'Follows from the dates'
              )}
            </dd>
            <dt className="text-muted">Monthly</dt>
            <dd className="text-[20px] leading-7 font-bold tracking-[-0.02em] tabular-nums">
              {formatINR(terms?.monthly ?? 0)}
            </dd>
          </dl>
        </FormSection>
      </div>
    </FormPage>
  );
}
