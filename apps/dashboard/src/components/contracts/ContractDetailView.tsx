'use client';

import type { ReactNode } from 'react';
import { EnvelopeSimple, MapPin, Phone, UserCircle, UserPlus } from '@phosphor-icons/react/ssr';
import {
  ContactLines,
  DETAIL_COLUMN,
  DETAIL_GRID,
  Facts,
  TextLink,
  Timeline,
} from '@/components/detail/parts';
import { FormSection } from '@/components/form/FormSection';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { useSession } from '@/components/session/SessionProvider';
import { STATUS_CHIP as STAFF_CHIP } from '@/components/staff/labels';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatCard } from '@/components/ui/StatCard';
import { getPageMeta } from '@/config/pages';
import { BOOKING_SERVICE_LABELS } from '@/lib/data/bookingRules';
import {
  isInForce,
  nextBilling,
  siteMonthly,
  termMonths,
  termProgress,
} from '@/lib/data/contractRules';
import { daysBetween, shiftDays } from '@/lib/dates';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import type { ContractPageData, ContractParty, ContractSiteDetail } from '@/types/contract';
import { STATUS_CHIP } from './ContractTable';
import { useLiveContracts } from './ContractsView';

const SITE_COLUMNS: DataTableColumn<ContractSiteDetail>[] = [
  {
    key: 'site',
    header: 'Site',
    render: (s) => (
      <span className="block">
        <span className="block font-semibold">{s.label}</span>
        <span className="block text-[11px] text-muted">{s.address}</span>
      </span>
    ),
  },
  {
    key: 'service',
    phone: 'plain',
    header: 'Service',
    width: '24%',
    render: (s) => s.serviceLabel,
  },
  {
    key: 'staff',
    phone: 'field',
    header: 'Crew',
    width: '12%',
    numeric: true,
    render: (s) => `${formatNumber(s.staff)} staff`,
  },
  {
    key: 'monthly',
    phone: 'aside',
    header: 'Per month',
    width: '18%',
    numeric: true,
    render: (s) => <span className="font-semibold">{formatINR(s.monthly)}</span>,
  },
];

/**
 * One contract on its own page: its terms and status, the contractor (the customer it is with),
 * the sites and service it covers, who works there, billing and its key dates. Contracts made in
 * this session are found here too; anything else is not found.
 */
export function ContractDetailView({
  id,
  data,
  notFound,
}: {
  id: string;
  data: ContractPageData;
  notFound: ReactNode;
}) {
  const { changes } = useSession();
  const contracts = useLiveContracts(data.contracts);
  const c = contracts.find((x) => x.id === id);
  if (!c) return notFound;
  const { today } = data;

  const added = changes.customers.find((x) => x.id === c.customerId);
  const party: ContractParty = data.parties.find((p) => p.id === c.customerId) ?? {
    id: c.customerId,
    name: c.customerName,
    kind: added?.kind ?? null,
    area: added?.area ?? '',
    contactName: added?.contactName || null,
    email: added?.email ?? null,
    phone: added?.phone ?? null,
    address: added?.address ?? added?.site.address ?? null,
    gstin: added?.gstin || null,
    joinedOn: added?.joinedOn ?? null,
  };
  const known = [...data.sites, ...changes.customers.map((x) => x.site)];
  const sites = c.siteIds.flatMap((siteId): ContractSiteDetail[] => {
    const s = known.find((x) => x.id === siteId);
    return s
      ? [
          {
            id: s.id,
            label: s.label,
            address: s.address,
            serviceLabel: BOOKING_SERVICE_LABELS[s.service],
            staff: s.staff,
            monthly: siteMonthly(s),
            status: s.status,
          },
        ]
      : [];
  });
  const people = data.people.filter((p) => c.siteIds.includes(p.siteId));
  const crew = sites.reduce((sum, s) => sum + s.staff, 0);
  const others = contracts.filter((x) => x.customerId === c.customerId && x.id !== c.id);
  const renewed = data.renewed.includes(c.id);
  const months = termMonths(c.start, c.end);
  const left = daysBetween(today, c.end);
  const billing = nextBilling(c, today);
  const chip = STATUS_CHIP[c.status];

  const remaining =
    c.status === 'draft'
      ? `Starts in ${daysBetween(today, c.start)} days`
      : c.status === 'expired'
        ? `Ended ${-left} days ago`
        : `${left} ${left === 1 ? 'day' : 'days'} left`;

  const meta = getPageMeta('/contracts/[id]', {
    ref: c.id,
    title: `Contract ${c.id}`,
    customer: c.customerName,
    period: `${formatDate(c.start)} to ${formatDate(c.end)}`,
  });

  return (
    <PageFrame
      scroll="page"
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={`${c.customerName} · ${c.scope}`}
          spacing="tight"
          actions={
            <Button variant="secondary" href={`/customers?c=${c.customerId}`}>
              View customer
            </Button>
          }
        />
      }
    >
      <section
        aria-label="Contract figures"
        className="mt-[3px] grid grid-cols-2 gap-[23px] @min-[680px]/content:grid-cols-4 phone:gap-3.5"
      >
        <StatCard
          shape="kpi"
          label="Monthly value"
          value={formatINR(c.monthly)}
          footnote="Billed on the 1st"
        />
        <StatCard
          shape="kpi"
          label="Value over the term"
          value={formatINR(c.monthly * months, { compact: true })}
          footnote={`${months} ${months === 1 ? 'month' : 'months'}`}
        />
        <StatCard
          shape="kpi"
          label="Sites"
          value={formatNumber(c.siteIds.length)}
          footnote={`${formatNumber(c.dailySites)} on daily service`}
        />
        <StatCard
          shape="kpi"
          label="Crew agreed"
          value={formatNumber(crew)}
          footnote={`${formatNumber(people.length)} placed now`}
        />
      </section>

      <div className="@container mt-3">
        <div className={DETAIL_GRID}>
          <div className={DETAIL_COLUMN}>
            <FormSection
              title="Contract details"
              action={
                <Chip dot variant={chip.variant}>
                  {chip.label}
                </Chip>
              }
            >
              <div className="rounded-[22px] bg-mist px-4 py-3.5">
                <div className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="font-semibold">{formatDate(c.start)}</span>
                  <span className="text-xs text-muted">{remaining}</span>
                  <span className="font-semibold">{formatDate(c.end)}</span>
                </div>
                <ProgressBar
                  className="mt-2.5"
                  tone="sky"
                  value={termProgress(c.start, c.end, today)}
                  aria-label={`Term passed. ${remaining}`}
                />
              </div>
              <div className="mt-2 grid gap-x-8 @min-[560px]:grid-cols-2">
                <Facts
                  className="@max-[560px]:[&>div:last-child]:border-b"
                  items={[
                    { label: 'Contract', value: c.id },
                    { label: 'Scope', value: c.scope },
                    { label: 'Term', value: `${months} months` },
                  ]}
                />
                <Facts
                  items={[
                    { label: 'Billing', value: 'Monthly, on the 1st' },
                    {
                      label: 'Next bill',
                      value: billing ? formatDate(billing) : 'None: the term is over',
                    },
                    {
                      label: 'Renewal',
                      value: renewed
                        ? 'Renewed'
                        : c.status === 'renewing'
                          ? `Due by ${formatDate(c.end, 'day')}`
                          : c.status === 'expired'
                            ? 'Not renewed'
                            : `Open from ${formatDate(shiftDays(c.end, -30), 'day')}`,
                    },
                  ]}
                />
              </div>
            </FormSection>

            <FormSection title="Sites and services">
              <DataTable
                columns={SITE_COLUMNS}
                rows={sites}
                rowSize="airy"
                minWidth="min-w-[440px]"
                getRowId={(s) => s.id}
                caption={`Sites under ${c.id}`}
              />
            </FormSection>

            <FormSection
              title="Staff at these sites"
              action={
                isInForce(c.status) && (
                  <Button size="sm" variant="secondary" icon={UserPlus} href="/assign-staff">
                    Assign staff
                  </Button>
                )
              }
            >
              {people.length === 0 ? (
                <p className="text-[13px] text-muted">
                  {c.status === 'draft'
                    ? 'The crew is placed when the contract starts.'
                    : 'Nobody is at these sites right now.'}
                </p>
              ) : (
                <ul className="grid gap-x-8 @min-[560px]:grid-cols-2">
                  {people.map((p) => (
                    <li
                      key={p.id}
                      className="flex min-h-[51px] items-center gap-3 border-b border-line-soft py-1.5"
                    >
                      <Avatar name={p.name} size={32} tone="ink" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <TextLink href={`/staff/${p.id}`} quiet className="text-[13px]">
                          {p.name}
                        </TextLink>
                        <p className="text-[11px] text-muted">{p.role}</p>
                      </div>
                      <Chip dot variant={STAFF_CHIP[p.status].variant}>
                        {STAFF_CHIP[p.status].label}
                      </Chip>
                    </li>
                  ))}
                </ul>
              )}
            </FormSection>
          </div>

          <div className={DETAIL_COLUMN}>
            <FormSection
              title="Contractor details"
              description="The customer this contract is with."
              action={
                <TextLink
                  href={`/customers?c=${party.id}`}
                  aria-label={`View ${party.name}`}
                  className="text-[13px]"
                >
                  View
                </TextLink>
              }
            >
              <div className="mb-4 flex items-center gap-3">
                <Avatar name={party.name} size={40} tone="ink" aria-hidden />
                <div className="min-w-0">
                  <p className="text-[15px] font-bold">{party.name}</p>
                  <p className="text-[11px] text-muted">
                    {[party.kind === 'retail' ? 'Retail customer' : 'Contract customer', party.area]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </div>
              <ContactLines
                items={[
                  { icon: UserCircle, label: 'Contact', value: party.contactName },
                  {
                    icon: Phone,
                    label: 'Phone',
                    value: party.phone,
                    href: `tel:${(party.phone ?? '').replace(/\s/g, '')}`,
                  },
                  {
                    icon: EnvelopeSimple,
                    label: 'Email',
                    value: party.email,
                    href: `mailto:${party.email ?? ''}`,
                  },
                  { icon: MapPin, label: 'Address', value: party.address },
                ].filter((l) => l.label !== 'Contact' || l.value)}
              />
              <Facts
                className="mt-3"
                items={[
                  { label: 'GSTIN', value: party.gstin },
                  {
                    label: 'Customer since',
                    value: party.joinedOn && formatDate(party.joinedOn, 'monthYear'),
                  },
                ]}
              />
            </FormSection>

            <FormSection title="Key dates">
              <Timeline
                items={[
                  { key: 'start', title: 'Service starts', date: c.start },
                  ...(billing ? [{ key: 'bill', title: 'Next bill', date: billing }] : []),
                  ...(renewed
                    ? []
                    : [
                        {
                          key: 'renew',
                          title: 'Renewal opens',
                          date: shiftDays(c.end, -30),
                        },
                      ]),
                  {
                    key: 'end',
                    title: renewed ? 'This term ends, renewed' : 'Term ends',
                    date: c.end,
                  },
                ]
                  .sort((a, b) => a.date.localeCompare(b.date))
                  .map(({ key, title, date }) => ({
                    key,
                    title,
                    detail: formatDate(date),
                    done: date <= today,
                  }))}
              />
            </FormSection>

            {others.length > 0 && (
              <FormSection title="Their other contracts">
                <ul className="-mt-2">
                  {others.map((o) => (
                    <li
                      key={o.id}
                      className="flex min-h-[51px] items-center justify-between gap-3 border-b border-line-soft py-1.5 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <TextLink href={`/contracts/${o.id}`} className="text-[13px]">
                          {o.id}
                        </TextLink>
                        <p className="text-[11px] text-muted">{o.scope}</p>
                      </div>
                      <Chip dot variant={STATUS_CHIP[o.status].variant}>
                        {STATUS_CHIP[o.status].label}
                      </Chip>
                    </li>
                  ))}
                </ul>
              </FormSection>
            )}
          </div>
        </div>
      </div>
    </PageFrame>
  );
}
