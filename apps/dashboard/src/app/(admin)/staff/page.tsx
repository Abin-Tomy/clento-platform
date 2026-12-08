import type { Metadata } from 'next';
import { FileText, Plus } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListSearch } from '@/components/list/ListSearch';
import { ListSelect } from '@/components/list/ListSelect';
import { ListToolbar } from '@/components/list/ListToolbar';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { Pagination } from '@/components/list/Pagination';
import { StaffPanel } from '@/components/staff/StaffPanel';
import { StaffTable } from '@/components/staff/StaffTable';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import { STAFF_TABS, STAFF_TAB_LABELS, getStaffList, getStaffSummary } from '@/lib/data/staff';
import { formatNumber } from '@/lib/format';
import { firstParam, hrefWith, parseEnum, parsePage, parseQuery } from '@/lib/list';

const meta = getPageMeta('/staff');

export const metadata: Metadata = { title: meta.title };

const PATH = '/staff';
/** 15-staff: six rows on the card. */
const PAGE_SIZE = 6;
const UNASSIGNED = 'unassigned';

/*
 * URL state: ?tab= (all; on-duty, on-leave, supervisors, drivers), ?q=, ?role= and ?site= (any),
 * ?page= (1) and ?s= (the person in the panel). Defaults stay out of the URL. Unknown values
 * fall back to the default; with ?s= and no ?page=, the page holding that person opens.
 */
export default async function StaffPage({ searchParams }: PageProps<'/staff'>) {
  const params = await searchParams;
  const summary = await getStaffSummary();
  const tab = parseEnum(params.tab, STAFF_TABS) ?? 'all';
  const q = parseQuery(params.q);
  const role = parseEnum(params.role, summary.roles);
  const site = parseEnum(params.site, [...summary.siteOptions.map((s) => s.id), UNASSIGNED]);
  const list = await getStaffList({
    tab,
    q,
    role,
    site,
    page: parsePage(params.page),
    pageSize: PAGE_SIZE,
    selected: firstParam(params.s) ?? null,
    pageGiven: firstParam(params.page) !== undefined,
  });
  const { info } = list;

  const subtitle = `${formatNumber(summary.total)} people across ${formatNumber(summary.sites)} sites. ${meta.subtitle}`;
  const filtered = q !== '' || role !== null || site !== null;
  const empty = (
    <ListEmptyState
      noun="staff"
      query={q}
      clearSearch={{ href: hrefWith(PATH, params, { q: null, page: null, s: null }) }}
      filtered={filtered || tab !== 'all'}
      clearFilters={{ href: hrefWith(PATH, {}, {}) }}
      hasData={summary.total > 0}
      noData={{
        description: 'Add your housekeeping team to assign them to bookings.',
        illustration: <Illustration name="empty" height={96} />,
      }}
    />
  );

  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={subtitle}
          spacing="tight"
          actions={
            <>
              {/* TODO(reports): download the attendance report. */}
              <Button variant="secondary" icon={FileText}>
                Attendance report
              </Button>
              {/* TODO(staff): the add staff form. */}
              <Button>
                <Plus size={16} weight="bold" aria-hidden />
                Add staff
              </Button>
            </>
          }
        />
      }
    >
      {/* 15 at 1440, rail closed: 846px list and 428px panel, 24px apart, from y 140. */}
      <div className="@container mt-[3px] flex min-h-0 flex-1 flex-col">
        <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] gap-[24px] @min-[960px]:grid-cols-[minmax(0,846fr)_minmax(0,428fr)] @min-[960px]:grid-rows-[minmax(0,1fr)]">
          <Card fill as="section" aria-label="Staff" className="min-w-0 pb-[28px]">
            <FilterTabs
              param="tab"
              aria-label="Staff by status and role"
              value={tab}
              defaultValue="all"
              items={STAFF_TABS.map((t) => ({
                value: t,
                label: STAFF_TAB_LABELS[t],
                count: list.counts[t],
              }))}
            />
            <ListToolbar grow className="mt-[14px]">
              <ListSearch
                surface="card"
                value={q}
                placeholder="Search staff"
                label="Search staff"
                className="min-w-[200px] flex-1"
              />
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
              key={hrefWith(PATH, params, { s: null })}
              rows={list.rows}
              selectedId={list.selected?.id ?? null}
              caption={`Staff, ${STAFF_TAB_LABELS[tab]}, page ${info.page} of ${info.pageCount}. Select a row to see the person in the panel.`}
              empty={empty}
            />
            <Pagination
              className="mt-2.5 pr-[2px]"
              noun="people"
              pathname={PATH}
              // Paging drops ?s=: the panel follows the first row of the new page.
              searchParams={{ ...params, s: undefined }}
              info={info}
            />
          </Card>
          {list.selected && <StaffPanel person={list.selected} />}
        </div>
      </div>
    </PageFrame>
  );
}
