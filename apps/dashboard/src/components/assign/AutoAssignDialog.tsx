import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Modal } from '@/components/ui/Modal';
import { formatNumber } from '@/lib/format';
import type { AssignPlan } from '@/types/assign';

/** The team proposed for every booking without staff, to check before anyone is notified. */
export function AutoAssignDialog({
  open,
  plan,
  onClose,
  onConfirm,
}: {
  open: boolean;
  plan: AssignPlan[];
  onClose: () => void;
  onConfirm: () => void;
}) {
  const ready = plan.filter((p) => p.people.length > 0).length;
  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth={620}
      title="Auto-assign staff"
      description="Chosen by role, distance, rating and who is free. Nobody is told until you confirm."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={ready === 0} onClick={onConfirm}>
            {ready === 0
              ? 'Nothing to assign'
              : `Assign ${formatNumber(ready)} ${ready === 1 ? 'booking' : 'bookings'}`}
          </Button>
        </>
      }
    >
      <ul className="-mr-2 max-h-[min(440px,50dvh)] overflow-y-auto pr-2 phone:max-h-none">
        {plan.map(({ booking: b, people, missing }) => (
          <li key={b.id} className="border-b border-line-soft py-3 first:pt-0 last:border-b-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold">{b.customerName}</p>
                <p className="mt-px text-[11px] text-muted">
                  {b.serviceLabel} · {b.window}
                </p>
              </div>
              {missing > 0 ? (
                <Chip dot variant="danger">
                  {formatNumber(missing)} short
                </Chip>
              ) : (
                b.urgent && (
                  <Chip dot variant="dark">
                    Urgent
                  </Chip>
                )
              )}
            </div>
            {missing > 0 ? (
              <p className="mt-2 text-xs leading-[17px] text-muted">
                Needs {formatNumber(b.staffNeeded)}, and{' '}
                {missing === b.staffNeeded
                  ? 'nobody is'
                  : `only ${formatNumber(b.staffNeeded - missing)} ${b.staffNeeded - missing === 1 ? 'is' : 'are'}`}{' '}
                free at that time. Left for you to assign.
              </p>
            ) : (
              <ul className="mt-2 flex flex-wrap gap-2">
                {people.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center gap-2 rounded-full bg-mist py-1 pr-3.5 pl-1"
                  >
                    <Avatar name={c.name} size={32} tone="ink" aria-hidden />
                    <span className="leading-tight">
                      <span className="block text-xs font-semibold">{c.name}</span>
                      <span className="block text-[11px] text-muted">
                        {c.role} · {c.distanceKm.toFixed(1)} km
                        {c.rating !== null && ` · ${c.rating.toFixed(1)}`}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </Modal>
  );
}
