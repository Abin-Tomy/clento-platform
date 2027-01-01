import Image from 'next/image';
import type { ReactNode } from 'react';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import { FOCUS_RING } from '@/lib/ui';
import type { StaffShift } from '@/types/staff';
import { SCENE_LABELS } from './labels';

/** A shift that has pictures. */
export type PhotoShift = StaffShift & { scene: NonNullable<StaffShift['scene']> };

export const hasPhotos = <T extends StaffShift>(s: T): s is T & Pick<PhotoShift, 'scene'> =>
  s.scene !== null;

/**
 * Each scene has two pairs of sample photos. The id picks one, so a shift or task keeps its pair.
 * The sum is halved because people often do the same work every second day: its odd or even would
 * then give them the same pair each time.
 */
const samplePair = (id: string) =>
  (Math.floor([...id].reduce((n, c) => n + c.charCodeAt(0), 0) / 2) % 2) + 1;

/** The two pictures of one shift or cleaning task, side by side. */
export function PhotoPair({
  shift,
  large = false,
}: {
  shift: Pick<PhotoShift, 'id' | 'scene'>;
  large?: boolean;
}) {
  const pair = samplePair(shift.id);
  return (
    <div className={cn('grid grid-cols-2 gap-2', large && 'gap-3 phone:grid-cols-1')}>
      {(['before', 'after'] as const).map((when) => (
        <figure key={when} className="min-w-0">
          <Image
            src={`/mock/work/${shift.scene}-${pair}-${when}.jpg`}
            alt={`${SCENE_LABELS[shift.scene]} ${when} the shift`}
            width={1120}
            height={770}
            sizes={large ? '(width < 980px) 90vw, 430px' : '(width < 980px) 45vw, 280px'}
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

export interface GalleryItem {
  /** The shift's or task's id. */
  id: string;
  scene: PhotoShift['scene'];
  title: string;
  /** The date, or who did it and when. */
  detail: ReactNode;
  onOpen: () => void;
}

/** Pairs of pictures with what they show, two across where there is room. Each opens larger. */
export function PhotoGallery({ items }: { items: GalleryItem[] }) {
  return (
    <div className="@container">
      <ul className="grid gap-x-6 gap-y-5 @min-[500px]:grid-cols-2 @min-[1100px]:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={item.onOpen}
              className={cn('block w-full rounded-[18px] text-left', FOCUS_RING)}
            >
              <PhotoPair shift={item} />
              <span className="mt-1.5 block text-[13px] font-semibold">{item.title}</span>
              <span className="block text-[11px] text-muted">
                {item.detail}
                <span className="sr-only">, see larger</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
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
      description={`${formatDate(shift.date)} · ${shift.name} shift · sample photos`}
    >
      <PhotoPair shift={shift} large />
    </Modal>
  );
}
