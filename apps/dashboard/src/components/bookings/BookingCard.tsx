import { Clock } from '@phosphor-icons/react/ssr';
import { Chip } from '@/components/ui/Chip';
import type { BookingRow } from '@/types/booking';
import { BookingStaff } from './BookingStaff';
import { CHECK_IN_LABELS, bookingTimeLabel } from './labels';

/*
 * One booking on the board (05-bookings): reference and urgency, customer, service and area,
 * then time on the left and staff or state on the right. 106px tall (05-bookings).
 * TODO(overlays): open the booking detail overlay on click once it exists. Not interactive yet.
 */
export function BookingCard({ row }: { row: BookingRow }) {
  return (
    <article
      aria-label={`${row.ref}, ${row.customerName}`}
      // 1px border + 11px = the 12px inset measured in 05-bookings.
      className="card-surface-sm rounded-board-card px-[11px] pt-[11px] pb-2"
    >
      <div className="flex h-[19px] items-center justify-between gap-2">
        <p className="text-[11px] leading-4 text-muted">{row.ref}</p>
        {row.urgent && (
          <Chip variant="dark" size="compact">
            Urgent
          </Chip>
        )}
      </div>
      <h3 className="mt-[3px] truncate text-[14px] leading-[18px] font-semibold">
        {row.customerName}
      </h3>
      <p className="mt-[2px] truncate text-[12px] leading-4 text-muted">
        {row.serviceLabel}
        {row.area && ` · ${row.area}`}
      </p>
      <div className="mt-[4px] flex min-h-6 items-center gap-1.5">
        <Clock size={13} weight="duotone" aria-hidden className="shrink-0 text-muted" />
        <p className="mr-auto min-w-0 text-[12px] leading-[14px] text-muted">
          {bookingTimeLabel(row)}
        </p>
        {row.status === 'new' ? (
          <Chip variant="dark" size="compact">
            Unassigned
          </Chip>
        ) : (
          <BookingStaff staff={row.staff} />
        )}
        {row.status === 'in-progress' && row.checkIn && (
          <Chip size="compact">{CHECK_IN_LABELS[row.checkIn]}</Chip>
        )}
        {row.status === 'completed' && row.rating !== null && (
          <Chip variant="accent" size="compact">
            Rated {row.rating.toFixed(1)}
          </Chip>
        )}
      </div>
    </article>
  );
}
