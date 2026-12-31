import Image from 'next/image';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import type { StaffShift } from '@/types/staff';
import { SCENE_LABELS } from './labels';

/** A shift that has pictures. */
export type PhotoShift = StaffShift & { scene: NonNullable<StaffShift['scene']> };

export const hasPhotos = (s: StaffShift): s is PhotoShift => s.scene !== null;

/** The two pictures of one shift, side by side. */
export function PhotoPair({ shift, large = false }: { shift: PhotoShift; large?: boolean }) {
  return (
    <div className={cn('grid grid-cols-2 gap-2', large && 'gap-3 phone:grid-cols-1')}>
      {(['before', 'after'] as const).map((when) => (
        <figure key={when} className="min-w-0">
          <Image
            src={`/mock/work/${shift.scene}-${when}.svg`}
            alt={`${SCENE_LABELS[shift.scene]} ${when} the shift`}
            width={640}
            height={440}
            unoptimized
            className={cn('h-auto w-full', large ? 'rounded-[22px]' : 'rounded-[16px]')}
          />
          <figcaption
            className={cn('mt-1.5 text-muted', large ? 'text-[13px]' : 'text-left text-[11px]')}
          >
            {when === 'before' ? 'Before' : 'After'}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** The pictures of one shift, large. */
export function PhotoDialog({ shift, onClose }: { shift: PhotoShift; onClose: () => void }) {
  return (
    <Modal
      open
      onClose={onClose}
      maxWidth={920}
      title={`${shift.section} at ${shift.place}`}
      description={`${formatDate(shift.date)} · ${shift.name} shift · sample pictures`}
    >
      <PhotoPair shift={shift} large />
    </Modal>
  );
}
