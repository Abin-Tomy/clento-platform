import { Plus } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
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
 * Four status columns, 23px apart (05-bookings). Below ~1000px of content width the board
 * scrolls sideways inside its own box, so the page never overflows.
 */
export function BookingBoard({ board }: { board: Board }) {
  return (
    // relative: keeps absolutely positioned sr-only text inside the scroller (else it widens the page).
    <div className="relative -mx-1 overflow-x-auto px-1 pb-1">
      <div className="grid min-w-[1000px] grid-cols-4 items-start gap-[23px]">
        {board.columns.map((column) => {
          const headingId = `board-${column.status}`;
          return (
            <section
              key={column.status}
              aria-labelledby={headingId}
              className="rounded-board bg-board px-3 pt-2 pb-[22px]"
            >
              <div className="mb-1.5 flex h-6 items-center pl-1">
                <span aria-hidden className={cn('size-[9px] rounded-full', DOT[column.status])} />
                <h2 id={headingId} className="ml-2 text-[14px] font-semibold">
                  {column.label}
                  <span className="sr-only">{`, ${column.rows.length}`}</span>
                </h2>
                <span
                  aria-hidden
                  className="ml-2 rounded-full bg-cream-strong px-2 text-[10px] leading-[14px] font-semibold text-muted tabular-nums"
                >
                  {column.rows.length}
                </span>
                {/* TODO(overlays): open New booking with this status preset. */}
                <button
                  type="button"
                  aria-label={`New booking in ${column.label}`}
                  className={cn(
                    'ml-auto grid size-6 place-items-center rounded-full hover:bg-white',
                    FOCUS_RING,
                  )}
                >
                  <Plus size={16} weight="bold" aria-hidden />
                </button>
              </div>
              {column.rows.length === 0 ? (
                <p className="px-1 py-3 text-[12px] text-muted">No bookings</p>
              ) : (
                <ul className="flex flex-col gap-[9px]">
                  {column.rows.map((row) => (
                    <li key={row.id}>
                      <BookingCard row={row} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
