import type { ChipVariant } from '@/components/ui/Chip';
import type { AttendanceDay, StaffDocument, StaffStatus } from '@/types/staff';

export const STATUS_CHIP: Record<StaffStatus, { variant: ChipVariant; label: string }> = {
  'on-duty': { variant: 'accent', label: 'On duty' },
  'on-the-way': { variant: 'neutral', label: 'On the way' },
  available: { variant: 'neutral', label: 'Available' },
  'on-leave': { variant: 'dark', label: 'On leave' },
};

export const DOCUMENT_LABELS: Record<StaffDocument, string> = {
  id: 'ID verified',
  police: 'Police check',
};

/** One attendance square: the day's state, or future for days still to come. */
export type WeekState = AttendanceDay | 'future';

export const WEEK_LABELS: Record<WeekState, string> = {
  present: 'Present',
  absent: 'Absent',
  off: 'Off day',
  before: 'Not joined yet',
  future: 'Still to come',
};
