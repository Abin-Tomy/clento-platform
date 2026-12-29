import { Avatar, initialsOf } from '@/components/ui/Avatar';
import type { BookingRow } from '@/types/booking';

/**
 * First crew member's avatar plus a "+N" bubble for the rest, 24px, 6px apart
 * (05-bookings: "RK +11"). Not overlapped like AvatarGroup.
 */
export function BookingStaff({ staff }: { staff: BookingRow['staff'] }) {
  if (staff.length === 0) return null;
  const [first, ...rest] = staff;
  return (
    <span
      role="img"
      aria-label={`Staff: ${staff.map((s) => s.name).join(', ')}`}
      className="inline-flex shrink-0 items-center gap-1.5"
    >
      <Avatar name={first.name} initials={initialsOf(first.name)} size={24} aria-hidden />
      {rest.length > 0 && (
        <span
          aria-hidden
          className="inline-grid size-6 place-items-center rounded-full bg-ink text-[10px] leading-none font-bold text-on-ink phone:text-[11px]"
        >
          +{rest.length}
        </span>
      )}
    </span>
  );
}
