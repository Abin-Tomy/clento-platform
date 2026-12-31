'use client';

import { useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { ListSelect } from '@/components/list/ListSelect';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SidePanel, useSheet } from '@/components/ui/SidePanel';
import {
  IN_STAFF_TAB,
  STAFF_TABS,
  STAFF_TAB_LABELS,
  UNASSIGNED,
  byStatusThenCode,
  filterStaff,
  staffCounts,
  staffSummary,
} from '@/lib/data/staffRules';
import { formatNumber } from '@/lib/format';
import { hrefWith, paginate, pageSlice, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { PageMeta } from '@/config/pages';
import type { StaffDetail } from '@/types/staff';
import { StaffPanel } from './StaffPanel';
import { StaffTable } from './StaffTable';

const PATH = '/staff';
/** 15-staff: six rows on the card. */
const PAGE_SIZE = 6;

export interface StaffViewProps {
  meta: PageMeta;
  staff: StaffDetail[];
  noDataIllustration: ReactNode;
}

/** The page with the filters in the URL (below a Suspense boundary, so the page stays static). */
export function StaffFromUrl(props: StaffViewProps) {
  return <StaffView {...props} search={useSearchParams().toString()} />;
}

/*
 * URL state: ?tab= (all; on-duty, on-leave, supervisors, drivers), ?q=, ?role= and ?site= (any),
 * ?page= (1) and ?s= (the person in the panel). Defaults stay out of the URL. Unknown values
 * fall back to the default; with ?s= and no ?page=, the page holding that person opens.
 * Filtering happens here, in the browser, so the list follows the people added in this session.
 */
export function StaffView({
  meta,
  staff,
  noDataIllustration,
  search,
}: StaffViewProps & { search: string }) {
  const params = new URLSearchParams(search);
  const { changes } = useSession();
  const people = useMemo(
    () => (changes.staff.length ? [...staff, ...changes.staff].sort(byStatusThenCode) : staff),
    [staff, changes.staff],
  );
  const summary = useMemo(() => staffSummary(people), [people]);
  const get = (key: string) => params.get(key) ?? undefined;
  const searchParams = Object.fromEntries(params.entries());
  const tab = parseEnum(get('tab'), STAFF_TABS) ?? 'all';
  const q = parseQuery(get('q'));
  const role = parseEnum(get('role'), summary.roles);
  const site = parseEnum(get('site'), [...summary.siteOptions.map((s) => s.id), UNASSIGNED]);
  const wanted = params.get('s');
  const sheet = useSheet(wanted !== null);

  const matching = filterStaff(people, { q, role, site });
  const counts = staffCounts(matching);
  const inTab = matching.filter(IN_STAFF_TAB[tab]);
  const at = wanted ? inTab.findIndex((r) => r.id === wanted) : -1;
  const page =
    params.get('page') === null && at >= 0
      ? Math.floor(at / PAGE_SIZE) + 1
      : parsePage(get('page'));
  const info = paginate(inTab.length, page, PAGE_SIZE);
  const rows = pageSlice(inTab, info);
  const selected = rows.find((r) => r.id === wanted) ?? rows[0] ?? null;

  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={`${formatNumber(summary.total)} people across ${formatNumber(summary.sites)} sites. ${meta.subtitle}`}
          spacing="tight"
          actions={
            <Button href="/staff/new">
              <Plus size={16} weight="bold" aria-hidden />
              Add staff
            </Button>
          }
        />
      }
    >
      {/* 15 at 1440, rail closed: 846px list and 428px panel, 24px apart, from y 140. */}
      <div className="@container mt-[3px] flex min-h-0 flex-1 flex-col">
        <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-[24px] @max-[960px]:[--row-active:transparent] @min-[960px]:grid-cols-[minmax(0,1fr)_340px] @min-[1280px]:grid-cols-[minmax(0,846fr)_minmax(0,428fr)] phone:gap-3.5">
          <Card fill as="section" aria-label="Staff" className="min-w-0 pb-[28px]">
            <FilterTabs
              param="tab"
              aria-label="Staff by status and role"
              value={tab}
              defaultValue="all"
              items={STAFF_TABS.map((t) => ({
                value: t,
                label: STAFF_TAB_LABELS[t],
                count: counts[t],
              }))}
            />
            <ListToolbar
              grow
              className="mt-[14px]"
              search={
                <ListSearch
                  surface="card"
                  value={q}
                  placeholder="Search staff"
                  label="Search staff"
                  className="min-w-[200px] flex-1"
                />
              }
            >
              <ListSelect
                surface="card"
                param="role"
                label="Role"
                value={role ?? 'all'}
                defaultValue="all"
                options={[
                  { value: 'all', label: 'Role' },
                  ...summary.roles.map((r) => ({ value: r, label: r })),
                ]}
              />
              <ListSelect
                surface="card"
                param="site"
                label="Site"
                value={site ?? 'all'}
                defaultValue="all"
                options={[
                  { value: 'all', label: 'Site' },
                  ...summary.siteOptions.map((s) => ({ value: s.id, label: s.name })),
                  { value: UNASSIGNED, label: 'Unassigned' },
                ]}
              />
            </ListToolbar>
            <StaffTable
              key={hrefWith(PATH, searchParams, { s: null })}
              rows={rows}
              selectedId={selected?.id ?? null}
              onOpen={sheet.open}
              caption={`Staff, ${STAFF_TAB_LABELS[tab]}, page ${info.page} of ${info.pageCount}. Select a row to see the person in the panel.`}
              empty={
                <ListEmptyState
                  noun="staff"
                  query={q}
                  clearSearch={{
                    href: hrefWith(PATH, searchParams, { q: null, page: null, s: null }),
                  }}
                  filtered={q !== '' || role !== null || site !== null || tab !== 'all'}
                  clearFilters={{ href: PATH }}
                  hasData={summary.total > 0}
                  noData={{
                    description: 'Add your housekeeping team to assign them to bookings.',
                    illustration: noDataIllustration,
                  }}
                />
              }
            />
            <Pagination
              className="mt-2.5 pr-[2px]"
              noun="people"
              pathname={PATH}
              // Paging drops ?s=: the panel follows the first row of the new page.
              searchParams={{ ...searchParams, s: undefined }}
              info={info}
            />
          </Card>
          {selected && (
            <SidePanel sheet={sheet} title={selected.name}>
              <StaffPanel person={selected} />
            </SidePanel>
          )}
        </div>
      </div>
    </PageFrame>
  );
}
