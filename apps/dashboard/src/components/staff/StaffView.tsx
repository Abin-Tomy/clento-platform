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
import { SectionTabs } from '@/components/list/SectionTabs';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  IN_STAFF_TAB,
  STAFF_GROUPS,
  STAFF_GROUP_LABELS,
  STAFF_TABS,
  STAFF_TAB_LABELS,
  UNASSIGNED,
  byStatusThenCode,
  filterStaff,
  staffCounts,
  staffSummary,
  withStaffChanges,
} from '@/lib/data/staffRules';
import { formatNumber } from '@/lib/format';
import { hrefWith, paginate, pageSlice, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { PageMeta } from '@/config/pages';
import type { CustomerStaff, StaffDetail } from '@/types/staff';
import { CustomerStaffList } from './CustomerStaffList';
import { StaffTable } from './StaffTable';

const PATH = '/staff';
const PAGE_SIZE = 8;

export interface StaffViewProps {
  meta: PageMeta;
  staff: StaffDetail[];
  /** Workers the customers added themselves. */
  customerStaff: CustomerStaff[];
  noDataIllustration: ReactNode;
}

/** The page with the filters in the URL (below a Suspense boundary, so the page stays static). */
export function StaffFromUrl(props: StaffViewProps) {
  return <StaffView {...props} search={useSearchParams().toString()} />;
}

/*
 * Two lists, picked with ?group=: Clento's own staff (the default) and the workers customers
 * added themselves (customer: CustomerStaffList). A row opens the person's page.
 *
 * URL state of the first: ?tab= (all; on-duty, on-leave, supervisors, drivers), ?q=, ?role= and
 * ?site= (any) and ?page= (1). Defaults stay out of the URL. Unknown values fall back to the
 * default. Filtering happens here, in the browser, so the list follows the people added in this
 * session.
 */
export function StaffView({
  meta,
  staff,
  customerStaff,
  noDataIllustration,
  search,
}: StaffViewProps & { search: string }) {
  const params = new URLSearchParams(search);
  const { changes } = useSession();
  const people = useMemo(
    () => (changes.staff.length ? [...staff, ...changes.staff].sort(byStatusThenCode) : staff),
    [staff, changes.staff],
  );
  const added = useMemo(
    () => withStaffChanges(customerStaff, changes.customerStaff),
    [customerStaff, changes.customerStaff],
  );
  const summary = useMemo(() => staffSummary(people), [people]);
  const get = (key: string) => params.get(key) ?? undefined;
  const group = parseEnum(get('group'), STAFF_GROUPS) ?? 'clento';
  const searchParams = Object.fromEntries(params.entries());
  const tab = parseEnum(get('tab'), STAFF_TABS) ?? 'all';
  const q = parseQuery(get('q'));
  const role = parseEnum(get('role'), summary.roles);
  const site = parseEnum(get('site'), [...summary.siteOptions.map((s) => s.id), UNASSIGNED]);

  const matching = filterStaff(people, { q, role, site });
  const counts = staffCounts(matching);
  const inTab = matching.filter(IN_STAFF_TAB[tab]);
  const info = paginate(inTab.length, parsePage(get('page')), PAGE_SIZE);
  const rows = pageSlice(inTab, info);

  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={
            group === 'customer'
              ? 'Workers the customers chose. They enrol in the staff app, then Clento invites them.'
              : `${formatNumber(summary.total)} people across ${formatNumber(summary.sites)} sites. ${meta.subtitle}`
          }
          spacing="tight"
          actions={
            group === 'clento' && (
              <Button href="/staff/new">
                <Plus size={16} weight="bold" aria-hidden />
                Add staff
              </Button>
            )
          }
        />
      }
      summary={
        <SectionTabs
          className="mt-[11px]"
          param="group"
          aria-label="Staff groups"
          value={group}
          items={STAFF_GROUPS.map((g) => ({
            value: g,
            label: STAFF_GROUP_LABELS[g],
            count: g === 'clento' ? people.length : added.length,
          }))}
        />
      }
    >
      <div className="mt-3 flex min-h-0 flex-1 flex-col">
        {group === 'customer' ? (
          <CustomerStaffList people={added} noDataIllustration={noDataIllustration} />
        ) : (
          <Card fill as="section" aria-label="Clento staff" className="min-w-0 pb-[28px]">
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
              rows={rows}
              caption={`Staff, ${STAFF_TAB_LABELS[tab]}, page ${info.page} of ${info.pageCount}. Select a row to open the person’s page.`}
              empty={
                <ListEmptyState
                  noun="staff"
                  query={q}
                  clearSearch={{
                    href: hrefWith(PATH, searchParams, { q: null, page: null }),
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
              searchParams={searchParams}
              info={info}
            />
          </Card>
        )}
      </div>
    </PageFrame>
  );
}
