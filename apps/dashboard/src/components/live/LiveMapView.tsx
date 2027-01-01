'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { CaretDown, Pause, Phone, Play } from '@phosphor-icons/react/ssr';
import { Facts } from '@/components/detail/parts';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { useListParams } from '@/components/list/useListParams';
import { PageLink, useCanOpen } from '@/components/session/PageLink';
import { initialsOf } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import type { PageMeta } from '@/config/pages';
import { cn } from '@/lib/cn';
import {
  LIVE_TABS,
  LIVE_TAB_LABELS,
  inLiveTab,
  liveMatches,
  placeAt,
  whereabouts,
} from '@/lib/data/liveRules';
import { formatTime } from '@/lib/format';
import { hrefWith, parseEnum, parseQuery } from '@/lib/list';
import { scrollBehavior } from '@/lib/motion';
import { FOCUS_RING } from '@/lib/ui';
import { isPhone } from '@/lib/use-phone';
import type { LiveJob, LiveMapData, PlacedPerson } from '@/types/live';
import { STATUS_FILL } from './labels';

const PATH = '/live-map';
const TICK_MS = 1000;

// The map library is large and needs the browser: only this page loads it, after the list.
const PeopleMap = dynamic(() => import('./PeopleMap').then((m) => m.PeopleMap), {
  ssr: false,
  loading: () => (
    <p className="grid h-full place-items-center text-[13px] text-muted">Loading the map</p>
  ),
});

/**
 * Live map: everyone on duty on a street map, next to the same people as a list. URL state:
 * ?status= (all), ?q= and ?p= (the person opened in the list and centred on the map).
 * The people on a trip move along it while the page is open (placeAt); Pause stops that.
 */
export function LiveMapView({ meta, data }: { meta: PageMeta; data: LiveMapData }) {
  const params = useSearchParams();
  const { navigate } = useListParams();
  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const mapBox = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), TICK_MS);
    return () => clearInterval(timer);
  }, [paused]);

  const searchParams = Object.fromEntries(params.entries());
  const q = parseQuery(params.get('q') ?? undefined);
  const tab = parseEnum(params.get('status') ?? undefined, LIVE_TABS) ?? 'all';
  const placed = useMemo(() => data.people.map((p) => placeAt(p, seconds)), [data.people, seconds]);
  const matching = useMemo(() => placed.filter((p) => liveMatches(p, q)), [placed, q]);
  const shown = useMemo(() => matching.filter((p) => inLiveTab(p, tab)), [matching, tab]);
  const asked = params.get('p');
  const selectedId = shown.some((p) => p.id === asked) ? asked : null;

  const pick = (id: string | null) => navigate({ p: id }, { replace: true, resetPage: false });

  const PauseIcon = paused ? Play : Pause;
  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
        />
      }
      summary={
        <div className="mt-[11px] flex flex-wrap items-center justify-between gap-3">
          <FilterTabs
            param="status"
            aria-label="People by status"
            value={tab}
            defaultValue="all"
            className="min-w-0"
            items={LIVE_TABS.map((t) => ({
              value: t,
              label: LIVE_TAB_LABELS[t],
              count: matching.filter((p) => inLiveTab(p, t)).length,
            }))}
          />
          <ListSearch
            value={q}
            placeholder="Search person, role or place"
            label="Search people on the map"
            className="w-[300px] phone:w-full"
          />
        </div>
      }
    >
      <div className="mt-3 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_340px] grid-rows-[minmax(0,1fr)] gap-[var(--card-gap)] @max-[960px]/content:grid-cols-[minmax(0,1fr)_280px] phone:grid-cols-[minmax(0,1fr)] phone:grid-rows-none">
        <Card padded={false} fill="stretch" as="section" aria-label="Map">
          <div
            ref={mapBox}
            className="min-h-0 flex-1 scroll-mt-20 phone:h-[56svh] phone:min-h-[300px] phone:flex-none"
          >
            <PeopleMap
              people={shown}
              places={data.places}
              selectedId={selectedId}
              glideMs={paused ? 0 : TICK_MS}
              onSelect={(id) => {
                pick(id);
                list.current
                  ?.querySelector(`[data-person="${id}"]`)
                  ?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
              }}
            >
              <button
                type="button"
                onClick={() => setPaused(!paused)}
                className={cn(
                  'flex h-9 cursor-pointer items-center gap-2 rounded-full border border-line bg-popup px-3.5 text-[12px] font-semibold text-ink hover:bg-mist touch:h-11',
                  FOCUS_RING,
                )}
              >
                <PauseIcon size={14} weight="fill" aria-hidden />
                {paused ? 'Resume updates' : 'Pause updates'}
              </button>
            </PeopleMap>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1 px-7 py-3 text-[12px] text-muted phone:px-4">
            {LIVE_TABS.filter((t) => t !== 'all').map((t) => (
              <span key={t} className="flex items-center gap-2">
                <span
                  aria-hidden
                  className={cn('size-3 rounded-full border border-line', STATUS_FILL[t])}
                />
                {LIVE_TAB_LABELS[t]}
              </span>
            ))}
            <span>Sample positions, sped up. Real ones come from the staff app.</span>
          </div>
        </Card>

        <Card
          fill
          as="section"
          aria-labelledby="live-people"
          className="max-h-full self-start phone:max-h-none phone:self-auto"
        >
          <h2
            id="live-people"
            className="mb-2 text-[15px] leading-tight font-bold tracking-[-0.01em]"
          >
            People on duty
          </h2>
          <CardBody>
            {shown.length === 0 ? (
              <ListEmptyState
                noun="people"
                query={q}
                clearSearch={{ href: hrefWith(PATH, searchParams, { q: null }) }}
                filtered={tab !== 'all'}
                clearFilters={{ href: PATH }}
                hasData={data.people.length > 0}
                noData={{ description: 'People show here once they start work in the staff app.' }}
              />
            ) : (
              <ul ref={list}>
                {shown.map((p) => (
                  <PersonRow
                    key={p.id}
                    person={p}
                    open={p.id === selectedId}
                    onToggle={() => {
                      const opening = p.id !== selectedId;
                      pick(opening ? p.id : null);
                      if (opening && isPhone())
                        mapBox.current?.scrollIntoView({
                          block: 'start',
                          behavior: scrollBehavior(),
                        });
                    }}
                  />
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </PageFrame>
  );
}

/** One person: what they are doing, and when opened, how to reach them and their job. */
function PersonRow({
  person: p,
  open,
  onToggle,
}: {
  person: PlacedPerson;
  open: boolean;
  onToggle: () => void;
}) {
  const canOpen = useCanOpen();
  const detailsId = `live-${p.id}`;
  const job = (j: LiveJob) => (
    <>
      <PageLink href={j.href}>{j.service}</PageLink>, {formatTime(j.start)}
    </>
  );
  return (
    <li data-person={p.id} className="border-b border-line-soft last:border-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? detailsId : undefined}
        onClick={onToggle}
        className={cn(
          '-mx-2 my-1 flex w-[calc(100%+16px)] cursor-pointer items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-mist',
          FOCUS_RING,
          'focus-visible:-outline-offset-2',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'grid size-[34px] shrink-0 place-items-center rounded-full text-[11px] font-bold',
            STATUS_FILL[p.status],
          )}
        >
          {initialsOf(p.name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold">{p.name}</span>
          <span className="block text-[12px] text-muted">{whereabouts(p)}</span>
        </span>
        <CaretDown
          size={14}
          weight="bold"
          aria-hidden
          className={cn(
            'shrink-0 text-muted transition-transform motion-reduce:transition-none',
            open && 'rotate-180',
          )}
        />
      </button>
      {open && (
        <div id={detailsId} className="pane-enter pb-3.5">
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              icon={Phone}
              href={`tel:${p.phone.replace(/\s/g, '')}`}
              aria-label={`Call ${p.name}`}
            >
              Call
            </Button>
            {canOpen(`/staff/${p.id}`) && (
              <Button size="sm" variant="secondary" href={`/staff/${p.id}`}>
                Open profile
              </Button>
            )}
          </div>
          <Facts
            className="mt-1.5"
            items={[
              { label: 'Role', value: p.role },
              { label: 'Status', value: LIVE_TAB_LABELS[p.status] },
              {
                label: p.status === 'on-the-way' ? 'Going to' : 'Place',
                value: <PageLink href={p.place.href}>{p.place.name}</PageLink>,
              },
              { label: 'Address', value: p.place.address },
              ...(p.status === 'on-the-way'
                ? [
                    {
                      label: 'Arrives in',
                      value: `${p.minutesLeft} min, ${p.kmLeft.toFixed(1)} km`,
                    },
                  ]
                : []),
              ...(p.job ? [{ label: 'Job', value: job(p.job) }] : []),
              ...(p.next
                ? [
                    { label: 'Next job', value: job(p.next) },
                    { label: 'Next customer', value: p.next.customer },
                  ]
                : []),
              {
                label: 'Last position',
                value: p.status === 'offline' ? formatTime(p.seenAt) : 'Just now',
              },
            ]}
          />
        </div>
      )}
    </li>
  );
}
