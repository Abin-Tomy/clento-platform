import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Checkbox } from './Checkbox';
import { ScrollArea } from './ScrollArea';

export interface DataTableColumn<Row> {
  key: string;
  header: ReactNode;
  align?: 'left' | 'right' | 'center';
  /** CSS width, e.g. "120px" or "30%". */
  width?: string;
  /** Right-aligns and uses tabular figures. */
  numeric?: boolean;
  /**
   * The cell's place when a row is a card, on phones. title: first line, the default for the
   * first column. aside: at the end of the first line. field (default): on the line below, with
   * the column's name before it. plain: the same without the name, for values that explain
   * themselves. foot: like plain, but on a last line of its own, so status chips sit in the same
   * spot on every card. end: at the end of the last line. hide: left out.
   */
  phone?: 'title' | 'aside' | 'field' | 'plain' | 'foot' | 'end' | 'hide';
  /**
   * Leaves the column out where the table is narrower than this (px) but still a table: a small
   * laptop, or a tablet on its side. Only for something the record itself also shows.
   */
  hideBelow?: 840 | 740 | 680;
  /** Cell content. Defaults to row[key]. */
  render?: (row: Row) => ReactNode;
}

export interface DataTableProps<Row> {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  getRowId: (row: Row) => string;
  /** Names a row for its checkbox ("Select order" plus the order reference). Defaults to "row <id>". */
  getRowLabel?: (row: Row) => string;
  /** Accessible table name (visually hidden caption). */
  caption: string;
  /** Adds a checkbox column and a header checkbox. Pass selectedIds + onSelectionChange to control it. */
  selectable?: boolean;
  /**
   * Where select-all lives: header (default) puts it in the header row; outside leaves that
   * cell empty because the page renders its own, e.g. a SelectionBar above the table (09).
   */
  selectAll?: 'header' | 'outside';
  /** Phones: a tap anywhere on a row ticks it. For rows with no link and no other action. */
  selectByRow?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  /** Rows whose checkbox cannot be ticked (shown dimmed), e.g. staff on leave. */
  isRowDisabled?: (row: Row) => boolean;
  /** Makes rows clickable (and focusable, Enter activates). */
  onRowClick?: (row: Row) => void;
  /**
   * The row shown in a side panel (14-customers, 15-staff): highlighted and marked
   * aria-current, separate from checkbox selection.
   */
  activeId?: string | null;
  /** A row for a record that was just added: it is tinted for a moment, then settles. */
  freshId?: string | null;
  /** Shown in place of the body when rows is empty. */
  empty?: ReactNode;
  /**
   * Narrowest the table gets before it scrolls in its card. Default 560px; 440px (06 staff);
   * 400px (17 invoices, which fit a half-width card from a 960px content area up).
   */
  minWidth?: 'min-w-[560px]' | 'min-w-[520px]' | 'min-w-[440px]' | 'min-w-[400px]';
  /** For a table of many columns: its cells sit closer together from this width down, not 780px. */
  tightBelow?: 880;
  /**
   * Row pitch: default 51px (07-orders), media 76px for rows with a TableCell.Product
   * thumbnail (09-products), roomy 65px (08-order-detail items), comfortable 57px
   * (11-inventory), airy 61px (14-customers, 15-staff), tight 51px with a 34px header
   * (13-contracts). All include the 1px separator.
   */
  rowSize?: 'default' | 'media' | 'roomy' | 'comfortable' | 'airy' | 'tight';
  /**
   * Inside a Card fill (step 14): the table body scrolls in a slim ScrollArea that takes the
   * card's remaining height, the header row stays put (sticky, white like the card's top) and
   * a focused row is never hidden under it.
   */
  fill?: boolean;
  className?: string;
}

const ROW_HEIGHT = {
  default: 'h-[51px]',
  media: 'h-[76px]',
  roomy: 'h-[65px]',
  comfortable: 'h-[57px]',
  airy: 'h-[61px]',
  tight: 'h-[51px]',
} as const;
/** Header row heights in px, for the sticky header's scroll padding. */
const HEADER_PX = {
  default: 42,
  media: 40,
  roomy: 34,
  comfortable: 31,
  airy: 34,
  tight: 34,
} as const;
/** Header row including its 1px rule: 42px in 07-orders, 40px in 09-products. */
const HEADER_HEIGHT = {
  default: 'h-[42px]',
  media: 'h-[40px]',
  roomy: 'h-[34px]',
  comfortable: 'h-[31px]',
  airy: 'h-[34px]',
  tight: 'h-[34px]',
} as const;

/** Sticky header cell: white (the card's top colour) with its 1px rule drawn inside. */
const STICKY_TH = 'sticky top-0 z-[1] bg-card shadow-[inset_0_-1px_0_var(--color-line)]';

const ALIGN = { left: 'text-left', right: 'text-right', center: 'text-center' } as const;

/**
 * Presentational table: no sorting or pagination. Callbacks (selection, row click) need a
 * client parent; without them it renders fine from a server component. On phones each row is a
 * card (.data-table in globals.css); a column's phone says where its cell goes.
 */
export function DataTable<Row>({
  columns,
  rows,
  getRowId,
  getRowLabel,
  caption,
  selectable = false,
  selectAll = 'header',
  selectByRow = false,
  selectedIds = [],
  onSelectionChange,
  isRowDisabled,
  onRowClick,
  activeId = null,
  freshId = null,
  empty,
  rowSize = 'default',
  minWidth = 'min-w-[560px]',
  tightBelow,
  fill = false,
  className,
}: DataTableProps<Row>) {
  const selected = new Set(selectedIds);
  const allIds = rows.map(getRowId);
  const allSelected = rows.length > 0 && allIds.every((id) => selected.has(id));
  const someSelected = !allSelected && allIds.some((id) => selected.has(id));
  const colCount = columns.length + (selectable ? 1 : 0);

  function toggleAll() {
    onSelectionChange?.(allSelected ? [] : allIds);
  }
  function toggleRow(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectionChange?.(allIds.filter((rowId) => next.has(rowId)));
  }
  /** A link or button inside the row does its own job, not the row's. */
  function onRowPress(event: MouseEvent<HTMLTableRowElement>, row: Row) {
    if ((event.target as Element).closest('a, button')) return;
    onRowClick?.(row);
  }
  function onRowKeyDown(event: KeyboardEvent<HTMLTableRowElement>, row: Row) {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onRowClick?.(row);
    }
  }

  const controlled = onSelectionChange !== undefined;

  const table = (
    <table
      data-tight={tightBelow}
      className={cn('data-table w-full border-collapse text-[13px]', minWidth)}
    >
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className={cn(fill ? '' : 'border-b border-line', HEADER_HEIGHT[rowSize])}>
          {selectable && (
            <th scope="col" className={cn('w-12 py-0 pr-3.5 pl-2.5 text-left', fill && STICKY_TH)}>
              {selectAll === 'header' ? (
                <span className="flex">
                  <Checkbox
                    size="sm"
                    aria-label="Select all rows"
                    {...(controlled
                      ? { checked: allSelected, onChange: toggleAll }
                      : { defaultChecked: false })}
                    indeterminate={someSelected}
                    disabled={rows.length === 0}
                  />
                </span>
              ) : (
                <span className="sr-only">Select</span>
              )}
            </th>
          )}
          {columns.map((col) => (
            <th
              key={col.key}
              scope="col"
              data-hide-below={col.hideBelow}
              style={col.width ? { width: col.width } : undefined}
              className={cn(
                // 07-orders: the table's outer cells keep 10px to its edges, inner cells 12px.
                'px-3 py-0 text-[11px] font-semibold tracking-[0.08em] whitespace-nowrap text-muted uppercase first:pl-2.5 last:pr-2.5',
                fill && STICKY_TH,
                ALIGN[col.numeric ? 'right' : (col.align ?? 'left')],
              )}
            >
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td data-phone="empty" colSpan={colCount} className="px-3 py-10 text-center text-muted">
              {empty ?? 'Nothing to show yet.'}
            </td>
          </tr>
        ) : (
          rows.map((row) => {
            const id = getRowId(row);
            const isSelected = selected.has(id);
            const isActive = activeId !== null && id === activeId;
            const isDisabled = isRowDisabled?.(row) ?? false;
            return (
              <tr
                key={id}
                data-selectable={selectable ? (selectByRow ? 'row' : 'box') : undefined}
                data-fresh={(freshId !== null && id === freshId) || undefined}
                aria-current={isActive ? 'true' : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onClick={onRowClick ? (e) => onRowPress(e, row) : undefined}
                onKeyDown={onRowClick ? (e) => onRowKeyDown(e, row) : undefined}
                className={cn(
                  'row-enter border-b border-line-soft',
                  ROW_HEIGHT[rowSize],
                  isActive
                    ? // Where the record opens in a sheet no row is marked behind it: on phones, and
                      // where the page sets --row-active.
                      'bg-(--row-active,var(--color-frost)) phone:bg-transparent'
                    : isDisabled
                      ? 'text-muted'
                      : cn('hover:bg-mist/70', isSelected && 'bg-mist'),
                  onRowClick &&
                    'cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus',
                )}
              >
                {selectable && (
                  <td
                    data-phone="select"
                    className="py-0 pr-3.5 pl-2.5"
                    // Only with a row handler: functions cannot cross from a server render.
                    onClick={onRowClick ? (e) => e.stopPropagation() : undefined}
                  >
                    {/* flex: centres the box in the row instead of on the text baseline. */}
                    <label className="flex">
                      <Checkbox
                        size="sm"
                        aria-label={`Select ${getRowLabel ? getRowLabel(row) : `row ${id}`}`}
                        disabled={isDisabled}
                        {...(controlled
                          ? { checked: isSelected, onChange: () => toggleRow(id) }
                          : { defaultChecked: false })}
                      />
                    </label>
                  </td>
                )}
                {columns.map((col, index) => (
                  <td
                    key={col.key}
                    data-phone={col.phone ?? (index === 0 ? 'title' : 'field')}
                    data-hide-below={col.hideBelow}
                    data-label={
                      index > 0 &&
                      (col.phone ?? 'field') === 'field' &&
                      typeof col.header === 'string'
                        ? col.header
                        : undefined
                    }
                    className={cn(
                      'px-3 py-0 text-ink first:pl-2.5 last:pr-2.5',
                      ALIGN[col.numeric ? 'right' : (col.align ?? 'left')],
                      col.numeric && 'tabular-nums',
                    )}
                  >
                    {col.render
                      ? col.render(row)
                      : String((row as Record<string, unknown>)[col.key] ?? '')}
                  </td>
                ))}
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );

  if (!fill)
    return (
      <div
        className={cn('data-table-box w-full overflow-x-auto phone:overflow-visible', className)}
      >
        {table}
      </div>
    );
  // -mr-[6px]: the scrollbar gutter sits in the card padding, so columns keep their widths.
  return (
    <ScrollArea
      axis="both"
      fade="bottom"
      // The header plus room for the rest of the row above a focused control (rows are up to
      // 57px, controls about 16px), so the sticky header never covers the focused row.
      scrollPaddingTop={HEADER_PX[rowSize] + 24}
      // scroll-pb: a focused row's control scrolls clear of the bottom fade, row and all.
      className={cn(
        'data-table-box -mr-[6px] min-h-0 w-[calc(100%+6px)] flex-1 scroll-pb-8',
        className,
      )}
    >
      {table}
    </ScrollArea>
  );
}
