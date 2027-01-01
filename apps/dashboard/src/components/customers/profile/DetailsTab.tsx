'use client';

import { useState } from 'react';
import { MapPin, PencilSimple } from '@phosphor-icons/react/ssr';
import { STATUS_CHIP as CONTRACT_CHIP } from '@/components/contracts/ContractTable';
import { DETAIL_COLUMN, DETAIL_GRID, Facts, Timeline } from '@/components/detail/parts';
import { FormSection } from '@/components/form/FormSection';
import { PageLink } from '@/components/session/PageLink';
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
import { cn } from '@/lib/cn';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import type { SuggestProduct } from '@/types/customerApp';
import { KIND_LABELS } from '../labels';
import { EditDetailsDialog } from './EditDetailsDialog';
import { useCustomerParts } from '../useCustomerParts';
import { ContactCard } from './ContactCard';
import type { LiveCustomer } from './useCustomerPage';

/** Suggestions shown beside the details; the rest are in their own tab. */
const TEASER = 4;

/** Business details: every sign-up answer, and who and what the customer is to Clento. */
export function DetailsTab({ live, products }: { live: LiveCustomer; products: SuggestProduct[] }) {
  const [editing, setEditing] = useState(false);
  const { sales, calls } = useCustomerParts();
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
      {(sales || calls) && (
        <section
          aria-label="Customer figures"
          className={cn(
            'grid grid-cols-2 gap-[23px] phone:gap-3.5',
            calls ? '@min-[680px]/content:grid-cols-4' : '@min-[680px]/content:grid-cols-3',
          )}
        >
          {sales && (
            <>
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
            </>
          )}
          {calls && (
            <StatCard
              shape="kpi"
              label="Open complaints"
              value={formatNumber(openTickets)}
              footnote={`${formatNumber(live.tickets.length)} in all`}
            />
          )}
        </section>
      )}

      <div className="@container mt-[23px] phone:mt-3.5">
        <div className={DETAIL_GRID}>
          <div className={DETAIL_COLUMN}>
            <FormSection
              title={INDUSTRY_LABELS[profile.industry]}
              description={`What they told us at sign-up. ${formatNumber(done)} of ${formatNumber(total)} questions answered.`}
              action={
                sales && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={PencilSimple}
                    onClick={() => setEditing(true)}
                  >
                    Edit details
                  </Button>
                )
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
            <ContactCard
              live={live}
              action={
                <Chip dot variant="neutral">
                  {KIND_LABELS[c.kind]}
                </Chip>
              }
            />

            {sales && offers.length > 0 && (
              <FormSection
                title="Suggested for them"
                action={
                  <PageLink href={`/customers/${c.id}?tab=suggestions`} className="text-[13px]">
                    See all {formatNumber(offers.length)}
                  </PageLink>
                }
              >
                <Facts
                  className="-mt-2"
                  items={offers.slice(0, TEASER).map((o) => ({ label: o.name, value: o.amount }))}
                />
              </FormSection>
            )}

            {sales && live.contracts.length > 0 && (
              <FormSection title="Contracts">
                <ul className="-mt-2">
                  {live.contracts.map((k) => (
                    <li
                      key={k.id}
                      className="flex min-h-[51px] items-center justify-between gap-3 border-b border-line-soft py-1.5 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <PageLink href={`/contracts/${k.id}`} className="text-[13px]">
                          {k.id}
                        </PageLink>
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

            {sales && (
              <FormSection title="Recent activity">
                {c.activity.length === 0 ? (
                  <p className="text-[13px] text-muted">No orders or bookings yet.</p>
                ) : (
                  <Timeline
                    items={c.activity.map((e) => ({
                      key: e.id,
                      title: (
                        <>
                          {e.href ? <PageLink href={e.href}>{e.subject}</PageLink> : e.subject}{' '}
                          <span className="font-normal">{e.text}</span>
                        </>
                      ),
                      detail: e.when,
                    }))}
                  />
                )}
              </FormSection>
            )}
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
