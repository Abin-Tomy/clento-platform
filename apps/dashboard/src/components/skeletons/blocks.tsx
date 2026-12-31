import type { ReactNode } from 'react';
import { PageFrame, type PageFrameProps } from '@/components/layout/PageFrame';
import { Card, CardSm } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { OVERVIEW_FRAME } from '@/components/overview/frame';
import { cn } from '@/lib/cn';

/*
 * Loading skeleton blocks (step 14). Each block copies the spacing of the real region it stands
 * in for (PageHeader, the KPI row, a list card, the board, a split layout), so a page's skeleton
 * puts its header, KPI row and first card where the page will draw them. Blocks are aria-hidden;
 * SkeletonPage adds the one visually hidden "Loading" status.
 */

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** A rounded bar. */
function Bar({ className }: { className: string }) {
  return <Skeleton className={cn('rounded-full', className)} />;
}

export interface SkeletonPageProps extends Omit<PageFrameProps, 'header'> {
  /** What is loading, read once by screen readers: "Loading orders". */
  label: string;
  header: ReactNode;
}

/** PageFrame with a skeleton in each slot and one polite "Loading" status. */
export function SkeletonPage({ label, header, ...frame }: SkeletonPageProps) {
  return (
    <PageFrame
      {...frame}
      header={
        <>
          <p role="status" className="sr-only">
            Loading {label}
          </p>
          {header}
        </>
      }
    />
  );
}

export interface PageHeaderSkeletonProps {
  /** Width class of the title bar, close to the real title's width. */
  titleWidth?: string;
  /** Action pills on the title row (buttons, filters). */
  actions?: number;
  /** Breadcrumb row only (03-overview). */
  breadcrumbOnly?: boolean;
  /** tight (default, as the pages use it): 8px to the content. default: the card gap. */
  spacing?: 'tight' | 'default';
}

/** PageHeader's boxes: a 40px breadcrumb row, the 46px title and the 16px subtitle. */
export function PageHeaderSkeleton({
  titleWidth = 'w-[320px]',
  actions = 0,
  breadcrumbOnly = false,
  spacing = 'tight',
}: PageHeaderSkeletonProps) {
  return (
    <header
      aria-hidden
      className={cn(spacing === 'tight' ? 'mb-2' : 'mb-[var(--card-gap)]', 'phone:mb-3')}
    >
      <div className="flex h-10 items-center phone:hidden">
        <Bar className="h-2 w-[110px]" />
      </div>
      {!breadcrumbOnly && (
        <div className="mt-1.5 flex items-end justify-between gap-6 phone:mt-0">
          <div className="min-w-0 phone:flex-1">
            <div className="flex h-[46px] items-center phone:h-[29px]">
              <Bar className={cn('h-[30px] phone:h-5 phone:max-w-[60%]', titleWidth)} />
            </div>
            <div className="mt-[3px] flex h-4 items-center">
              <Bar className="h-2 w-[280px] max-w-full" />
            </div>
          </div>
          {actions > 0 && (
            <div className="flex shrink-0 items-center gap-[9px] phone:hidden">
              {range(actions).map((i) => (
                <Bar key={i} className="h-10 w-[118px]" />
              ))}
            </div>
          )}
        </div>
      )}
    </header>
  );
}

export interface KpiRowSkeletonProps {
  count?: number;
  /** compact: 75px StatCards (07-orders). default: 87px StatCards (contracts, inventory, finance). */
  shape?: 'default' | 'compact';
  /** Spacing above the row, as on the real page (mt-[11px], pt-[3px]). */
  className?: string;
}

/** The KPI row: StatCard-sized small cards, 23px apart, four across once they fit. */
export function KpiRowSkeleton({ count = 4, shape = 'default', className }: KpiRowSkeletonProps) {
  return (
    <div
      aria-hidden
      className={cn(
        'grid grid-cols-2 gap-[23px] @min-[680px]/content:grid-cols-4 phone:gap-3.5',
        className,
      )}
    >
      {range(count).map((i) => (
        <CardSm
          key={i}
          className={cn(
            'flex flex-col justify-center gap-3 px-[17px]',
            shape === 'compact' ? 'h-[75px]' : 'h-[87px]',
          )}
          padded={false}
        >
          <Bar className="h-2 w-24" />
          <Bar className="h-[18px] w-20" />
        </CardSm>
      ))}
    </div>
  );
}

/** Pills in a row: filter tabs, view tabs, toolbar controls. */
function Pills({ widths, className }: { widths: string[]; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      {widths.map((w, i) => (
        <Bar key={i} className={cn('h-9', w)} />
      ))}
    </div>
  );
}

/** Table rows under a header line, clipped by the card. */
function TableRows({ rows, columns }: { rows: number; columns: number }) {
  const widths = ['w-16', 'w-24', 'w-36', 'w-14', 'w-20', 'w-16', 'w-12'];
  return (
    <div className="mt-3 min-h-0 flex-1 overflow-hidden">
      <div className="flex h-[42px] items-center gap-6 border-b border-line phone:hidden">
        {range(columns).map((c) => (
          <Bar key={c} className={cn('h-[7px] flex-1', c === 0 ? 'max-w-12' : 'max-w-20')} />
        ))}
      </div>
      {range(rows).map((r) => (
        <div
          key={r}
          className="flex h-[51px] items-center gap-6 border-b border-line phone:h-[78px] phone:[&>*:nth-child(n+4)]:hidden"
        >
          {range(columns).map((c) => (
            <Bar
              key={c}
              className={cn('h-[9px] flex-1', widths[(c + r) % widths.length], 'max-w-36')}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export interface ListCardSkeletonProps {
  /** Filter tabs above the toolbar (orders, products, customers). */
  tabs?: boolean;
  /** Toolbar controls right of the search pill. */
  controls?: number;
  rows?: number;
  columns?: number;
  /**
   * Like Card fill (default true): size to the rows up to the body height, then clip.
   * 'stretch' always takes the full height (Orders, Products).
   */
  fill?: boolean | 'stretch';
  /** Card spacing, as on the real page (mt-2.5, mt-[11px]). */
  className?: string;
}

/** A list card: tabs, search and filter pills, the table header and rows. */
export function ListCardSkeleton({
  tabs = true,
  controls = 3,
  rows = 12,
  columns = 6,
  fill = true,
  className,
}: ListCardSkeletonProps) {
  return (
    <Card fill={fill} aria-hidden className={cn('pb-[28px]', className)}>
      {tabs && <Pills widths={['w-[74px]', 'w-[92px]', 'w-[120px]', 'w-[96px]', 'w-[80px]']} />}
      <div
        className={cn(
          'flex items-center justify-between gap-4 phone:flex-wrap phone:gap-2.5 phone:overflow-hidden',
          tabs && 'mt-3',
        )}
      >
        <Bar className="h-9 w-[280px] phone:h-11 phone:w-full" />
        <Pills widths={range(controls).map((i) => (i % 2 ? 'w-[96px]' : 'w-[132px]'))} />
      </div>
      <TableRows rows={rows} columns={columns} />
    </Card>
  );
}

export interface PanelSkeletonProps {
  /** Placeholder rows under the panel heading. */
  rows?: number;
  /** dark: CardDark-like ink panel (selection summaries). */
  className?: string;
  /** Fill the grid cell height (list columns) instead of sizing to the rows. */
  fill?: boolean;
  /** Size to the rows at the top of a grid cell (side panels). False in a flex column. */
  selfStart?: boolean;
}

/** A side panel or list column: heading, then avatar rows. */
export function PanelSkeleton({
  rows = 4,
  className,
  fill = false,
  selfStart = !fill,
}: PanelSkeletonProps) {
  return (
    <Card
      fill={fill}
      aria-hidden
      // Side panels are sheets where they do not fit, so nothing stands in for them there.
      className={cn(
        'min-w-0',
        selfStart && '@max-[960px]:hidden @min-[960px]:self-start phone:hidden',
        className,
      )}
    >
      <Bar className="h-3 w-32" />
      <Bar className="mt-2 h-2 w-44" />
      <ul className={cn('mt-6 grid gap-4', fill && 'min-h-0 flex-1 overflow-hidden')}>
        {range(rows).map((i) => (
          <li key={i} className="flex items-center gap-3.5">
            <Skeleton className="size-[38px] shrink-0 rounded-full" />
            <span className="grid min-w-0 flex-1 gap-[7px]">
              <Bar className="h-[9px] w-full max-w-44" />
              <Bar className="h-[7px] w-full max-w-[101px]" />
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export interface SplitSkeletonProps {
  /** Grid template from the breakpoint up, copied from the real page. */
  template: string;
  /** Gap class, copied from the real page. */
  gap?: string;
  /** Spacing above, as on the real page: mt-[3px] under the header, mt-3 under a KPI row. */
  className?: string;
  children: ReactNode;
}

/** The split layouts (list plus panel, three columns): the real page's container and grid. */
export function SplitSkeleton({
  template,
  gap = 'gap-[23px] phone:gap-3.5',
  className = 'mt-[3px]',
  children,
}: SplitSkeletonProps) {
  return (
    <div aria-hidden className={cn('@container flex min-h-0 flex-1 flex-col', className)}>
      <div className={cn('grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)]', gap, template)}>
        {children}
      </div>
    </div>
  );
}

/** One booking-sized card on a board column. */
function BoardCard() {
  return (
    <div className="flex h-[107px] shrink-0 flex-col justify-center gap-3 rounded-board-card bg-card px-4">
      <Bar className="h-[9px] w-36" />
      <Bar className="h-[7px] w-24" />
      <div className="flex items-center gap-2">
        <Skeleton className="size-6 rounded-full" />
        <Bar className="h-[7px] w-16" />
      </div>
    </div>
  );
}

/** The bookings board: four full-height columns, each a header and its cards. */
export function BoardSkeleton({ columns = 4 }: { columns?: number }) {
  return (
    <div aria-hidden className="mt-2.5 flex min-h-0 flex-1 flex-col">
      <div className="scroll-hidden flex min-h-0 flex-1 overflow-x-auto overflow-y-hidden pb-1">
        <div className="grid min-h-0 min-w-[840px] flex-1 grid-cols-4 grid-rows-[minmax(0,1fr)] gap-[23px] @max-[1060px]/content:gap-3 phone:min-w-0 phone:auto-cols-[min(84vw,340px)] phone:grid-flow-col phone:grid-cols-none phone:gap-3 tablet:auto-cols-[260px]">
          {range(columns).map((c) => (
            <section
              key={c}
              className="flex min-h-0 flex-col overflow-hidden rounded-board bg-board px-3 pt-2 pb-[22px]"
            >
              <div className="flex h-[30px] shrink-0 items-center justify-between px-1">
                <Bar className="h-[9px] w-24" />
                <Bar className="h-4 w-7" />
              </div>
              <div className="flex min-h-0 flex-col gap-[9px]">
                {range(5 - (c % 2)).map((i) => (
                  <BoardCard key={i} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

/** View tabs and toolbar row above the board (bookings summary slot). */
export function ToolbarRowSkeleton() {
  return (
    <div
      aria-hidden
      className="flex h-[39px] items-center justify-between gap-6 phone:h-auto phone:flex-wrap phone:gap-2.5 phone:overflow-hidden"
    >
      <Pills widths={['w-[86px]', 'w-[70px]', 'w-[90px]']} />
      <Pills widths={['w-[220px]', 'w-[110px]', 'w-[120px]']} />
    </div>
  );
}

/** SectionTabs: the 32px tabs that pick a page's section, 11px under the header. */
export function SectionTabsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div aria-hidden className="mt-[11px] flex h-8 items-center gap-2 touch:h-11">
      {range(count).map((i) => (
        <Bar key={i} className={cn('h-8 touch:h-11', i % 2 ? 'w-[140px]' : 'w-[112px]')} />
      ))}
    </div>
  );
}

/** A form-like card: section heading, then label and 38px field pairs. */
function FieldsCard({ height, small = false }: { height: number; small?: boolean }) {
  const Surface = small ? CardSm : Card;
  const fields = Math.max(1, Math.floor((height - 90) / 62));
  return (
    <Surface aria-hidden className="min-w-0 overflow-hidden" style={{ height }}>
      <Bar className="h-3 w-36" />
      <Bar className="mt-2 h-2 w-52" />
      <div className="mt-6 grid gap-[18px]">
        {range(fields).map((i) => (
          <div key={i} className="grid gap-1.5">
            <Bar className="h-2 w-20" />
            <Bar className="h-[38px] w-full" />
          </div>
        ))}
      </div>
    </Surface>
  );
}

export interface ColumnsSkeletonProps {
  /** Grid template from the breakpoint up, copied from the real page. */
  template: string;
  /** Card heights at 1440x900 per column, top to bottom. */
  columns: number[][];
  /** Container spacing, as on the real page (mt-[3px], mt-1). */
  className?: string;
  gap?: string;
}

/** Page-scroll layouts: columns of cards with the real page's grid and card heights. */
export function ColumnsSkeleton({
  template,
  columns,
  className = 'mt-[3px]',
  gap = 'gap-[23px] phone:gap-3.5',
}: ColumnsSkeletonProps) {
  return (
    <div aria-hidden className={cn('@container', className)}>
      <div className={cn('grid grid-cols-[minmax(0,1fr)] items-start', gap, template)}>
        {columns.map((cards, c) => (
          <div key={c} className={cn('flex min-w-0 flex-col', gap)}>
            {cards.map((h, i) => (
              <FieldsCard key={i} height={h} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Order detail: items and timeline on the left, customer and delivery on the right. */
export function DetailSkeleton() {
  return (
    <ColumnsSkeleton
      template="@min-[900px]:grid-cols-[minmax(0,755fr)_minmax(0,339fr)]"
      columns={[
        [187, 326],
        [189, 268],
      ]}
    />
  );
}

/** Product edit and new: the three form columns (10-product-edit). */
export function FormSkeleton() {
  return (
    <ColumnsSkeleton
      template="@min-[960px]:grid-cols-[minmax(0,527fr)_minmax(0,439fr)_minmax(0,290fr)]"
      columns={[
        [451, 194],
        [217, 237],
        [197, 289],
      ]}
    />
  );
}

/** Overview (03): hero, three stat tiles and the chart card; quick links and two cards. */
export function OverviewSkeleton() {
  return (
    <div aria-hidden className={OVERVIEW_FRAME}>
      <div className="grid gap-[var(--ov-gap)] @min-[1000px]:grid-cols-[minmax(0,690fr)_minmax(0,406fr)]">
        <div className="flex min-w-0 flex-col gap-[var(--ov-gap)]">
          <section className="flex h-[var(--hero-h)] flex-col justify-center gap-4 rounded-hero bg-mist pl-[34px] phone:h-[170px] phone:pl-5">
            <Bar className="h-3 w-40" />
            <Bar className="h-10 w-72 max-w-[85%]" />
            <Bar className="h-9 w-36" />
          </section>
          <div className="grid gap-[14px] @min-[560px]:grid-cols-3 phone:grid-cols-3 phone:gap-2">
            {range(3).map((i) => (
              <CardSm
                key={i}
                className="flex h-[131px] flex-col justify-between [@media(max-height:840px)]:h-[113px]"
              >
                <Skeleton className="size-9 rounded-full" />
                <Bar className="h-2 w-24" />
                <Bar className="h-5 w-20" />
              </CardSm>
            ))}
          </div>
          <Card className="flex min-h-[calc(var(--plot-h)+110px)] flex-1 flex-col">
            <div className="flex items-center justify-between">
              <Bar className="h-3 w-32" />
              <Bar className="h-8 w-40" />
            </div>
            <Skeleton className="mt-6 min-h-0 flex-1 rounded-[18px]" />
          </Card>
        </div>
        <div className="flex min-w-0 flex-col gap-[var(--ov-gap)]">
          {/* Business figures: two a row, four when the columns stack (as on the page). */}
          <div className="grid grid-cols-2 gap-[14px] @min-[700px]:@max-[999px]:grid-cols-4">
            {range(4).map((i) => (
              <CardSm
                key={i}
                className="flex h-[87px] min-w-0 flex-col justify-between px-[17px] pt-[12px] pb-[12px]"
              >
                <Bar className="h-2 w-24" />
                <Bar className="h-6 w-20" />
                <Bar className="h-2 w-28 max-w-full" />
              </CardSm>
            ))}
          </div>
          {/* Today: orders and bookings in one row. */}
          <div className="grid grid-cols-2 gap-[14px]">
            {range(2).map((i) => (
              <div key={i} className="flex h-[70px] items-center gap-2.5 rounded-full bg-mist pl-3">
                <Skeleton className="size-10 shrink-0 rounded-full bg-page" />
                <Bar className="h-[9px] w-16" />
              </div>
            ))}
          </div>
          <PanelSkeleton rows={2} selfStart={false} className="h-[147px] overflow-hidden" />
          <PanelSkeleton
            rows={2}
            selfStart={false}
            className="min-h-[189px] flex-1 overflow-hidden"
          />
        </div>
      </div>
    </div>
  );
}
