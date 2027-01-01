'use client';

import { useState } from 'react';
import { EnvelopeSimple, MapPin, PencilSimple, Phone, UserCircle } from '@phosphor-icons/react/ssr';
import { STATUS_CHIP as CONTRACT_CHIP } from '@/components/contracts/ContractTable';
import {
  ContactLines,
  DETAIL_COLUMN,
  DETAIL_GRID,
  Facts,
  TextLink,
  Timeline,
} from '@/components/detail/parts';
import { FormSection } from '@/components/form/FormSection';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ModalPresence } from '@/components/ui/Presence';
import { StatCard } from '@/components/ui/StatCard';
import {
  INDUSTRY_LABELS,
  QUESTION_GROUPS,
  answered,
  formatAnswer,
  questionsFor,
} from '@/lib/data/industryRules';
import { missing, suggestProducts, suggestServices } from '@/lib/data/suggestRules';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import type { SuggestProduct } from '@/types/customerApp';
import { KIND_LABELS } from '../labels';
import { EditDetailsDialog } from './EditDetailsDialog';
import type { LiveCustomer } from './useCustomerPage';

/** Suggestions shown beside the details; the rest are in their own tab. */
const TEASER = 4;

/** Business details: every sign-up answer, and who and what the customer is to Clento. */
export function DetailsTab({ live, products }: { live: LiveCustomer; products: SuggestProduct[] }) {
  const [editing, setEditing] = useState(false);
  const { customer: c, profile } = live;
  const questions = questionsFor(profile.industry);
  const { done, total } = answered(profile);
  const openTickets = live.tickets.filter((t) => t.status !== 'resolved').length;

  const offers = [
    ...suggestServices(profile, c.sites)
      .filter((s) => s.state !== 'have')
      .map((s) => ({
        key: s.service,
        name: s.label,
        amount: `${formatNumber(s.staff)} ${s.staff === 1 ? 'person' : 'people'}`,
      })),
    ...suggestProducts(profile, products, live.bought)
      .filter((s) => s.state !== 'have')
      .map((s) => ({
        key: s.product.id,
        name: s.product.name,
        amount: `${formatNumber(missing(s))} more a month`,
      })),
  ];

  return (
    <>
      <section
        aria-label="Customer figures"
        className="grid grid-cols-2 gap-[23px] @min-[680px]/content:grid-cols-4 phone:gap-3.5"
      >
        <StatCard
          shape="kpi"
          label="Lifetime spend"
          value={formatINR(c.spent, { compact: true })}
          footnote={`Customer since ${c.since}`}
        />
        <StatCard
          shape="kpi"
          label="Orders"
          value={formatNumber(c.orders)}
          footnote="Products, last 30 days"
        />
        <StatCard
          shape="kpi"
          label="Outstanding"
          value={formatINR(c.outstanding)}
          footnote={c.overdue ? 'Some of it is overdue' : 'Nothing overdue'}
        />
        <StatCard
          shape="kpi"
          label="Open complaints"
          value={formatNumber(openTickets)}
          footnote={`${formatNumber(live.tickets.length)} in all`}
        />
      </section>

      <div className="@container mt-[23px] phone:mt-3.5">
        <div className={DETAIL_GRID}>
          <div className={DETAIL_COLUMN}>
            <FormSection
              title={INDUSTRY_LABELS[profile.industry]}
              description={`What they told us at sign-up. ${formatNumber(done)} of ${formatNumber(total)} questions answered.`}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  icon={PencilSimple}
                  onClick={() => setEditing(true)}
                >
                  Edit details
                </Button>
              }
            >
              <div className="grid gap-5">
                {QUESTION_GROUPS.map((group) => {
                  const own = questions.filter((q) => q.group === group.id);
                  const half = Math.ceil(own.length / 2);
                  const fact = (q: (typeof own)[number]) => ({
                    label: q.label,
                    value: formatAnswer(q, profile.answers[q.key]),
                  });
                  return (
                    <section key={group.id} aria-label={group.label}>
                      <h3 className="text-[13px] font-bold">{group.label}</h3>
                      <div className="grid gap-x-8 @min-[620px]:grid-cols-2">
                        <Facts
                          className="@max-[620px]:[&>div:last-child]:border-b"
                          items={own.slice(0, half).map(fact)}
                        />
                        <Facts items={own.slice(half).map(fact)} />
                      </div>
                    </section>
                  );
                })}
              </div>
            </FormSection>

            <FormSection title="Sites and services">
              <ul className="-mt-2">
                {c.sites.map((site) => (
                  <li
                    key={site.id}
                    className="flex min-h-[51px] items-center gap-3 border-b border-line-soft py-2 last:border-b-0"
                  >
                    <MapPin size={18} weight="duotone" aria-hidden className="shrink-0 text-link" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold">{site.address}</p>
                      <p className="text-[11px] text-muted">
                        {site.serviceLabel} · {formatNumber(site.staff)} staff
                      </p>
                    </div>
                    <Chip dot variant={site.status === 'active' ? 'accent' : 'neutral'}>
                      {site.status === 'active' ? 'Active' : 'Paused'}
                    </Chip>
                  </li>
                ))}
              </ul>
            </FormSection>
          </div>

          <div className={DETAIL_COLUMN}>
            <FormSection
              title="Contact"
              action={
                <Chip dot variant="neutral">
                  {KIND_LABELS[c.kind]}
                </Chip>
              }
            >
              <ContactLines
                items={[
                  {
                    icon: UserCircle,
                    label: 'Contact person',
                    value: [profile.contactName, profile.contactRole.toLowerCase()]
                      .filter(Boolean)
                      .join(', '),
                  },
                  {
                    icon: Phone,
                    label: 'Phone',
                    value: live.phone,
                    href: `tel:${(live.phone ?? '').replace(/\s/g, '')}`,
                  },
                  {
                    icon: EnvelopeSimple,
                    label: 'Email',
                    value: live.email,
                    href: `mailto:${live.email ?? ''}`,
                  },
                  { icon: MapPin, label: 'Billing address', value: live.address },
                ]}
              />
              <Facts
                className="mt-3"
                items={[
                  { label: 'GSTIN', value: profile.gstin },
                  { label: 'Signed up', value: formatDate(live.joinedOn) },
                ]}
              />
            </FormSection>

            {offers.length > 0 && (
              <FormSection
                title="Suggested for them"
                action={
                  <TextLink href={`/customers/${c.id}?tab=suggestions`} className="text-[13px]">
                    See all {formatNumber(offers.length)}
                  </TextLink>
                }
              >
                <Facts
                  className="-mt-2"
                  items={offers.slice(0, TEASER).map((o) => ({ label: o.name, value: o.amount }))}
                />
              </FormSection>
            )}

            {live.contracts.length > 0 && (
              <FormSection title="Contracts">
                <ul className="-mt-2">
                  {live.contracts.map((k) => (
                    <li
                      key={k.id}
                      className="flex min-h-[51px] items-center justify-between gap-3 border-b border-line-soft py-1.5 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <TextLink href={`/contracts/${k.id}`} className="text-[13px]">
                          {k.id}
                        </TextLink>
                        <p className="text-[11px] text-muted">
                          {k.scope} · until {formatDate(k.end)}
                        </p>
                      </div>
                      <Chip dot variant={CONTRACT_CHIP[k.status].variant}>
                        {CONTRACT_CHIP[k.status].label}
                      </Chip>
                    </li>
                  ))}
                </ul>
              </FormSection>
            )}

            <FormSection title="Recent activity">
              {c.activity.length === 0 ? (
                <p className="text-[13px] text-muted">No orders or bookings yet.</p>
              ) : (
                <Timeline
                  items={c.activity.map((e) => ({
                    key: e.id,
                    title: (
                      <>
                        {e.href ? <TextLink href={e.href}>{e.subject}</TextLink> : e.subject}{' '}
                        <span className="font-normal">{e.text}</span>
                      </>
                    ),
                    detail: e.when,
                  }))}
                />
              )}
            </FormSection>
          </div>
        </div>
      </div>
      <ModalPresence open={editing}>
        {editing && (
          <EditDetailsDialog
            id={c.id}
            name={c.name}
            profile={profile}
            onClose={() => setEditing(false)}
          />
        )}
      </ModalPresence>
    </>
  );
}
