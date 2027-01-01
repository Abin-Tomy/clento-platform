'use client';

import Link from 'next/link';
import { MapPin, Phone, UserCircle } from '@phosphor-icons/react/ssr';
import { ContactLines } from '@/components/detail/parts';
import { useCanOpen } from '@/components/session/PageLink';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { StatCard } from '@/components/ui/StatCard';
import { cn } from '@/lib/cn';
import { INDUSTRY_LABELS, keyFacts } from '@/lib/data/industryRules';
import { formatINR, formatNumber } from '@/lib/format';
import { FOCUS_RING } from '@/lib/ui';
import type { CustomerDetail } from '@/types/customer';
import { KIND_LABELS } from './labels';
import { useCustomerParts } from './useCustomerParts';

/** The selected customer (14, right panel): a summary that leads to their own page, with only
 * what the role includes (useCustomerParts). */
export function CustomerPanel({ customer: c }: { customer: CustomerDetail }) {
  const facts = keyFacts(c.profile);
  const { sales, calls, work } = useCustomerParts();
  const canOpen = useCanOpen();
  const onlyCalls = calls && !sales && !work;
  return (
    <Card
      fill
      as="aside"
      aria-labelledby="customer-panel-name"
      className="min-w-0 pt-[40px] pb-[26px] @min-[960px]:max-h-full @min-[960px]:self-start"
    >
      <CardBody key={c.id} className="pane-enter">
        <div className="flex items-start gap-3">
          <Avatar name={c.name} size={52} tone="ink" aria-hidden />
          <div className="min-w-0 flex-1">
            <h2
              id="customer-panel-name"
              className="text-[26px] leading-[33px] font-bold tracking-[-0.03em] [overflow-wrap:anywhere]"
            >
              {c.name}
            </h2>
            <p className="text-[11px] text-muted">
              {INDUSTRY_LABELS[c.industry]} · {c.area} · since {c.since}
            </p>
          </div>
          <Chip dot variant="neutral" className="mt-[14px]">
            {KIND_LABELS[c.kind]}
          </Chip>
        </div>

        {sales && (
          <div className="mt-[14px] grid grid-cols-3 gap-[22px] phone:gap-2">
            <StatCard
              shape="pill"
              label="Lifetime spend"
              value={formatINR(c.spent, { compact: true })}
            />
            <StatCard shape="pill" label="Orders" value={formatNumber(c.orders)} />
            <StatCard shape="pill" label="Outstanding" value={formatINR(c.outstanding)} />
          </div>
        )}

        <div className="mt-[14px] flex flex-wrap gap-2">
          <Button href={`/customers/${c.id}`}>View full profile</Button>
          {calls && c.phone && (
            <Button
              variant="secondary"
              icon={Phone}
              href={`tel:${c.phone.replace(/\s/g, '')}`}
              aria-label={`Call ${c.profile.contactName}`}
            >
              Call
            </Button>
          )}
          {sales && (
            <Button variant="secondary" href={`/customers/${c.id}?tab=suggestions`}>
              Suggestions
            </Button>
          )}
        </div>

        {onlyCalls ? (
          <div className="mt-4">
            <ContactLines
              items={[
                {
                  icon: UserCircle,
                  label: 'Contact person',
                  value: [c.profile.contactName, c.profile.contactRole.toLowerCase()]
                    .filter(Boolean)
                    .join(', '),
                },
                { icon: Phone, label: 'Phone', value: c.phone },
              ]}
            />
          </div>
        ) : (
          facts.length > 0 && (
            <>
              <h3 className="mt-[18px] text-[13px] font-semibold">Business details</h3>
              <dl className="mt-[7px] grid grid-cols-2 gap-x-5">
                {facts.map((f) => (
                  <div
                    key={f.label}
                    className="flex items-baseline justify-between gap-2 border-b border-line-soft py-1.5"
                  >
                    <dt className="min-w-0 text-[11px] leading-[14px] text-muted">{f.label}</dt>
                    <dd className="text-right text-xs leading-4 font-semibold">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )
        )}
        {(sales || work) && c.lowMaterials > 0 && (
          <p className="mt-3 text-xs">
            <Link
              href={`/customers/${c.id}?tab=materials`}
              className={cn(
                'touch-area rounded-sm font-bold text-link hover:underline',
                FOCUS_RING,
              )}
            >
              {formatNumber(c.lowMaterials)} {c.lowMaterials === 1 ? 'material' : 'materials'}
            </Link>{' '}
            running low at their property
          </p>
        )}

        <h3 className="mt-[18px] text-[13px] font-semibold">Sites and locations</h3>
        <ul className="mt-[5px]">
          {c.sites.map((site) => (
            <li
              key={site.id}
              className="flex min-h-[43px] items-center gap-3 border-b border-line-soft py-1.5"
            >
              <MapPin size={16} weight="duotone" aria-hidden className="ml-px shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs leading-4 font-semibold">{site.address}</p>
                <p className="text-[11px] leading-[14px] text-muted">
                  {site.serviceLabel} · {formatNumber(site.staff)} staff
                </p>
              </div>
              <Chip dot variant={site.status === 'active' ? 'accent' : 'neutral'}>
                {site.status === 'active' ? 'Active' : 'Paused'}
              </Chip>
            </li>
          ))}
        </ul>

        {sales && (
          <>
            <h3 className="mt-[18px] text-[13px] font-semibold">Recent activity</h3>
            {c.activity.length === 0 ? (
              <p className="mt-2 text-xs text-muted">No orders or bookings yet.</p>
            ) : (
              <ol className="mt-[9px] ml-[18px] border-l border-line pl-[14px]">
                {c.activity.map((event) => (
                  <li key={event.id} className="relative pb-[12px] last:pb-0">
                    <span
                      aria-hidden
                      className="absolute top-[3px] -left-[20px] size-[10px] rounded-full bg-ink"
                    />
                    <p className="text-xs leading-4">
                      {event.href && canOpen(event.href) ? (
                        <Link
                          href={event.href}
                          className={cn(
                            'touch-area rounded-sm font-bold hover:underline',
                            FOCUS_RING,
                          )}
                        >
                          {event.subject}
                        </Link>
                      ) : (
                        <span className="font-bold">{event.subject}</span>
                      )}{' '}
                      {event.text}
                    </p>
                    <p className="text-[11px] leading-[14px] text-muted">{event.when}</p>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </CardBody>
    </Card>
  );
}
