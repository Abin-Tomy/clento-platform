import Link from 'next/link';
import { Plus } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
import { ScrollArea } from '@/components/ui/ScrollArea';
import type { BookingBoard as Board, BookingStatus } from '@/types/booking';
import { BookingCard } from './BookingCard';

/* Column header dots: greys of different strength, as measured in 05-bookings (assigned lightest). */
const DOT: Record<BookingStatus, string> = {
  new: 'bg-ink/75',
  assigned: 'bg-ink/25',
  'in-progress': 'bg-ink/60',
  completed: 'bg-ink/80',
};

/*
 * Four status columns, 23px apart (05-bookings). The columns fill the page body's height; each
 * keeps its header and scrolls its cards inside (step 14). Below ~1000px of content width the
 * board scrolls sideways with a hidden scrollbar and snaps to columns, so the page never
 * overflows. Phones: columns as wide as most of the screen, so the next one shows at the edge;
 * swipe between them.
 */
export function BookingBoard({
  board,
  onOpen,
}: {
  board: Board;
  /** Opens a booking's details from its card. */
  onOpen: (id: string, card: HTMLElement) => void;
}) {
  return (
    // relative: keeps absolutely positioned sr-only text inside the scroller (else it widens the page).
    <div className="scroll-hidden relative -mx-1 flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden px-1 pb-1 phone:-mx-4 phone:scroll-px-4 phone:px-4">
      <div className="grid min-h-0 min-w-[840px] flex-1 grid-cols-4 grid-rows-[minmax(0,1fr)] gap-[23px] @max-[1060px]/content:gap-3 phone:min-w-0 phone:auto-cols-[min(84vw,340px)] phone:grid-flow-col phone:grid-cols-none phone:grid-rows-none phone:items-start phone:gap-3 phone:pr-4 tablet:auto-cols-[260px]">
        {board.columns.map((column) => {
          const headingId = `board-${column.status}`;
          return (
            <section
              key={column.status}
              aria-labelledby={headingId}
              className="flex min-h-0 snap-start flex-col rounded-board bg-board px-3 pt-2 pb-[22px] @max-[1060px]/content:px-2 phone:px-3!"
            >
              <div className="mb-1.5 flex h-6 shrink-0 items-center pl-1">
                <span aria-hidden className={cn('size-[9px] rounded-full', DOT[column.status])} />
                <h2 id={headingId} className="ml-2 text-[14px] font-semibold">
                  {column.label}
                  <span className="sr-only">{`, ${column.rows.length}`}</span>
                </h2>
                <span
                  aria-hidden
                  className="ml-2 rounded-full bg-silver-mid px-2 text-[10px] leading-[14px] font-semibold text-muted tabular-nums phone:text-[11px] phone:leading-4"
                >
                  {column.rows.length}
                </span>
                {/* New booking, with this column's status when a new booking can have it
                    (only New: a booking has no staff until someone is assigned). */}
                <Link
                  href={`/bookings/new?status=${column.status}`}
                  aria-label={`New booking in ${column.label}`}
                  className={cn(
                    'ml-auto grid size-6 place-items-center rounded-full hover:bg-surface touch:-my-2 touch:size-11',
                    FOCUS_RING,
                  )}
                >
                  <Plus size={16} weight="bold" aria-hidden />
                </Link>
              </div>
              {column.rows.length === 0 ? (
                <p className="px-1 py-3 text-[12px] text-muted">No bookings</p>
              ) : (
                // Reaches 8px into the column's padding so the slim scrollbar sits beside the cards.
                <ScrollArea
                  fade="both"
                  aria-label={`${column.label} bookings`}
                  className="-mr-2 min-h-0 flex-1 pr-0.5"
                >
                  <ul className="flex flex-col gap-[9px]">
                    {column.rows.map((row) => (
                      <li key={row.id}>
                        <BookingCard row={row} onOpen={onOpen} />
                      </li>
                    ))}
                  </ul>
                </ScrollArea>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
