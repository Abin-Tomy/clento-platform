import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Plus, TrayArrowDown } from '@phosphor-icons/react/ssr';
import { BookingBoard } from '@/components/bookings/BookingBoard';
import { BookingTable } from '@/components/bookings/BookingTable';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListFilterButton } from '@/components/list/ListFilterButton';
import { ListSearch } from '@/components/list/ListSearch';
import { ListSelect } from '@/components/list/ListSelect';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import {
  BOOKING_DAYS,
  BOOKING_SERVICE_LABELS,
  BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
  getBookingBoard,
  getBookingList,
  getBookingSummary,
} from '@/lib/data/bookings';
import { hrefWith, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { BookingFilter, BookingView, ServiceId } from '@/types/booking';

const meta = getPageMeta('/bookings');

export const metadata: Metadata = { title: meta.title };

const PATH = '/bookings';
const PAGE_SIZE = 10;
const VIEWS: readonly BookingView[] = ['board', 'list', 'calendar', 'map'];
const VIEW_LABELS: Record<BookingView, string> = {
  board: 'Board',
  list: 'List',
  calendar: 'Calendar',
  map: 'Map',
};
const SERVICES = Object.keys(BOOKING_SERVICE_LABELS) as ServiceId[];
const DAY_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'tomorrow', label: 'Tomorrow' },
];
const SERVICE_OPTIONS = [
  { value: 'all', label: 'All services' },
  ...SERVICES.map((s) => ({ value: s, label: BOOKING_SERVICE_LABELS[s] })),
];

/*
 * URL state: ?view= (board), ?day= (today), ?service= (all), ?q=, and in the list view
 * ?status= (all) and ?page= (1). Defaults stay out of the URL. Unknown values fall back to
 * the default and a page past the end shows the last page.
 */
export default async function BookingsPage({ searchParams }: PageProps<'/bookings'>) {
  const params = await searchParams;
  const view = parseEnum(params.view, VIEWS) ?? 'board';
  const filter: BookingFilter = {
    day: parseEnum(params.day, BOOKING_DAYS) ?? 'today',
    service: parseEnum(params.service, SERVICES),
    q: parseQuery(params.q),
  };
  const summary = await getBookingSummary();

  const subtitle = [
    `${summary.today} today`,
    `${summary.needStaff} need${summary.needStaff === 1 ? 's' : ''} staff`,
    `${summary.runningLate} running late`,
  ].join(' · ');

  const clearHref = hrefWith(PATH, params, { q: null, service: null, page: null, status: null });
  const noMatches = (
    <EmptyState
      as="h3"
      title={filter.q ? 'No bookings match your search' : 'No bookings here'}
      description={
        filter.q
          ? `Nothing matches "${filter.q}" with these filters. Check the spelling or clear the search.`
          : 'No bookings for this day and service.'
      }
      action={
        <Button href={clearHref} variant="secondary" size="sm">
          Clear filters
        </Button>
      }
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
              {/* TODO(export): download the current view as CSV. */}
              <Button variant="secondary" icon={TrayArrowDown}>
                Export
              </Button>
              {/* TODO(overlays): open the New booking overlay. */}
              <Button>
                <Plus size={16} weight="bold" aria-hidden />
                New booking
              </Button>
            </>
          }
        />
      }
      summary={
        <>
          {/* 05-bookings: view tabs and filters at y 140, board columns at y 186. */}
          <ListToolbar
            className="pt-[3px]"
            start={
              <FilterTabs
                param="view"
                aria-label="View"
                variant="pill"
                value={view}
                defaultValue="board"
                items={VIEWS.map((v) => ({ value: v, label: VIEW_LABELS[v] }))}
              />
            }
          >
            <ListSearch value={filter.q} placeholder="Search bookings" className="w-[230px]" />
            <ListSelect
              param="day"
              label="Day"
              value={filter.day}
              defaultValue="today"
              options={DAY_OPTIONS}
            />
            <ListSelect
              param="service"
              label="Service"
              value={filter.service ?? 'all'}
              defaultValue="all"
              options={SERVICE_OPTIONS}
            />
            {/* TODO(overlays): open the filters panel (staff, area, status). Not built yet. */}
            <ListFilterButton label="Filters" />
          </ListToolbar>
        </>
      }
    >
      <div className="mt-2.5 flex min-h-0 flex-1 flex-col">
        {view === 'board' && (await renderBoard(filter, noMatches))}
        {view === 'list' && (await renderList(filter, params, noMatches))}
        {(view === 'calendar' || view === 'map') && (
          <Card>
            <EmptyState
              as="h2"
              illustration={<Illustration name="empty" height={96} />}
              title={`${VIEW_LABELS[view]} view is not ready yet`}
              description="Use Board or List to see these bookings for now."
              action={
                <Button href={hrefWith(PATH, params, { view: null })} variant="secondary" size="sm">
                  Open the board
                </Button>
              }
            />
          </Card>
        )}
      </div>
    </PageFrame>
  );
}

async function renderBoard(filter: BookingFilter, empty: ReactNode) {
  const board = await getBookingBoard(filter);
  if (board.total === 0) return <Card>{empty}</Card>;
  return <BookingBoard board={board} />;
}

async function renderList(
  filter: BookingFilter,
  params: Awaited<PageProps<'/bookings'>['searchParams']>,
  empty: ReactNode,
) {
  const status = parseEnum(params.status, BOOKING_STATUSES);
  const list = await getBookingList({
    ...filter,
    status,
    page: parsePage(params.page),
    pageSize: PAGE_SIZE,
  });
  const { info } = list;
  const caption = `Bookings, ${status ? BOOKING_STATUS_LABELS[status] : 'all statuses'}, page ${info.page} of ${info.pageCount}`;
  return (
    <Card fill="stretch" className="px-[29px] pt-[26px] pb-[18px]">
      <FilterTabs
        className="mb-3"
        param="status"
        aria-label="Status"
        value={status ?? 'all'}
        defaultValue="all"
        items={[
          { value: 'all', label: 'All', count: list.countAll },
          ...BOOKING_STATUSES.map((s) => ({
            value: s,
            label: BOOKING_STATUS_LABELS[s],
            count: list.counts[s],
          })),
        ]}
      />
      <BookingTable rows={list.rows} caption={caption} empty={empty} />
      <Pagination
        className="mt-3"
        noun="bookings"
        pathname={PATH}
        searchParams={params}
        info={info}
      />
    </Card>
  );
}
