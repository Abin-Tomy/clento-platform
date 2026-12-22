'use client';

import { useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListSearch } from '@/components/list/ListSearch';
import { ListSelect } from '@/components/list/ListSelect';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  BOOKING_DAYS,
  BOOKING_SERVICES,
  BOOKING_SERVICE_LABELS,
  BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
  bookingBoard,
  bookingList,
  bookingSummary,
  filterBookings,
  mergeBookingRows,
  type DayDates,
} from '@/lib/data/bookingRules';
import { hrefWith, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { PageMeta } from '@/config/pages';
import type { AreaPoint } from '@/types/assign';
import type { BookingFilter, BookingRow, BookingView } from '@/types/booking';
import { BookingBoard } from './BookingBoard';
import { BookingDetail, useBookingDetail } from './BookingDetail';
import { BookingMap } from './BookingMap';
import { BookingTable } from './BookingTable';
import { BookingTimeline } from './BookingTimeline';

const PATH = '/bookings';
const PAGE_SIZE = 10;
const VIEWS: readonly BookingView[] = ['board', 'list', 'calendar', 'map'];
const VIEW_LABELS: Record<BookingView, string> = {
  board: 'Board',
  list: 'List',
  calendar: 'Calendar',
  map: 'Map',
};
const DAY_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'tomorrow', label: 'Tomorrow' },
];
const SERVICE_OPTIONS = [
  { value: 'all', label: 'All services' },
  ...BOOKING_SERVICES.map((s) => ({ value: s, label: BOOKING_SERVICE_LABELS[s] })),
];

/** Stored booking rows with the bookings made and staffed in this session. */
export function useLiveBookingRows(rows: BookingRow[], dayDates: DayDates): BookingRow[] {
  const { changes } = useSession();
  return useMemo(
    () => mergeBookingRows(rows, changes.bookings, changes.assignments, dayDates),
    [rows, changes.bookings, changes.assignments, dayDates],
  );
}

/*
 * URL state: ?view= (board), ?day= (today), ?service= (all), ?q=, ?b= (the booking whose details
 * are open) and in the list view ?status= (all) and ?page= (1). Defaults stay out of the URL. Unknown values fall back to
 * the default and a page past the end shows the last page. Filtering happens here, in the
 * browser, so the board, the list and the header line follow the bookings made in this session.
 */
export interface BookingsViewProps {
  meta: PageMeta;
  rows: BookingRow[];
  dayDates: DayDates;
  areas: AreaPoint[];
}

/** The page with the filters in the URL (below a Suspense boundary, so the page stays static). */
export function BookingsFromUrl(props: BookingsViewProps) {
  return <BookingsView {...props} search={useSearchParams().toString()} />;
}

/** The page for the given params. With none (the static HTML), today's board. */
export function BookingsView({
  meta,
  rows: storedRows,
  dayDates,
  areas,
  search,
}: BookingsViewProps & { search: string }) {
  const params = new URLSearchParams(search);
  const { baseline } = useSession();
  const rows = useLiveBookingRows(storedRows, dayDates);
  const searchParams = Object.fromEntries(params.entries());
  const get = (key: string) => params.get(key) ?? undefined;
  const view = parseEnum(get('view'), VIEWS) ?? 'board';
  const filter: BookingFilter = {
    day: parseEnum(get('day'), BOOKING_DAYS) ?? 'today',
    service: parseEnum(get('service'), BOOKING_SERVICES),
    q: parseQuery(get('q')),
  };
  const summary = bookingSummary(rows.filter((r) => r.day === 'today'));

  const subtitle = [
    `${summary.today} today`,
    `${summary.needStaff} need${summary.needStaff === 1 ? 's' : ''} staff`,
    `${summary.runningLate} running late`,
  ].join(' · ');

  const clearHref = hrefWith(PATH, searchParams, {
    q: null,
    service: null,
    page: null,
    status: null,
  });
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

  const matching = filterBookings(rows, filter);
  const detail = useBookingDetail(params.get('b'));

  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={subtitle}
          spacing="tight"
          actions={
            <Button href="/bookings/new">
              <Plus size={16} weight="bold" aria-hidden />
              New booking
            </Button>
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
            search={
              <ListSearch
                value={filter.q}
                placeholder="Search bookings"
                className="w-[230px] phone:w-full"
              />
            }
          >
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
          </ListToolbar>
        </>
      }
    >
      <div className="mt-2.5 flex min-h-0 flex-1 flex-col">
        {view === 'board' &&
          (matching.length === 0 ? (
            <Card>{noMatches}</Card>
          ) : (
            <BookingBoard board={bookingBoard(matching)} onOpen={detail.open} />
          ))}
        {view === 'list' && (
          <BookingListCard
            rows={matching}
            searchParams={searchParams}
            empty={noMatches}
            onOpen={detail.open}
          />
        )}
        {view === 'calendar' &&
          (matching.length === 0 ? (
            <Card>{noMatches}</Card>
          ) : (
            <BookingTimeline
              rows={matching}
              now={filter.day === 'today' ? baseline.now : null}
              onOpen={detail.open}
            />
          ))}
        {view === 'map' &&
          (matching.length === 0 ? (
            <Card>{noMatches}</Card>
          ) : (
            <BookingMap rows={matching} areas={areas} onOpen={detail.open} />
          ))}
      </div>
      <BookingDetail
        booking={rows.find((r) => r.id === detail.id) ?? null}
        morphing={detail.morphing}
        onClose={detail.close}
      />
    </PageFrame>
  );
}

function BookingListCard({
  rows,
  searchParams,
  empty,
  onOpen,
}: {
  rows: BookingRow[];
  searchParams: Record<string, string>;
  empty: ReactNode;
  onOpen: (id: string) => void;
}) {
  const status = parseEnum(searchParams.status, BOOKING_STATUSES);
  const list = bookingList(rows, status, parsePage(searchParams.page), PAGE_SIZE);
  const { info } = list;
  const caption = `Bookings, ${status ? BOOKING_STATUS_LABELS[status] : 'all statuses'}, page ${info.page} of ${info.pageCount}`;
  return (
    <Card fill="stretch" className="px-[29px] pt-[26px] pb-[18px] phone:p-4">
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
      <BookingTable rows={list.rows} caption={caption} empty={empty} onOpen={onOpen} />
      <Pagination
        className="mt-3"
        noun="bookings"
        pathname={PATH}
        searchParams={searchParams}
        info={info}
      />
    </Card>
  );
}
