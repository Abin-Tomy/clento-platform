import type { ChipVariant } from '@/components/ui/Chip';
import type {
  AttendanceDay,
  InvitationStatus,
  ShiftState,
  StaffDocument,
  StaffStatus,
  WorkScene,
} from '@/types/staff';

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

/** Clento's invitation to a customer's worker. */
export const INVITATION_CHIP: Record<InvitationStatus, { variant: ChipVariant; label: string }> = {
  'not-sent': { variant: 'neutral', label: 'Not sent' },
  sent: { variant: 'accent', label: 'Waiting' },
  interested: { variant: 'success', label: 'Interested' },
  declined: { variant: 'dark', label: 'Not interested' },
};

export const SHIFT_CHIP: Record<ShiftState, { variant: ChipVariant; label: string }> = {
  done: { variant: 'success', label: 'Done' },
  missed: { variant: 'danger', label: 'Missed' },
  'in-progress': { variant: 'accent', label: 'Now' },
  upcoming: { variant: 'neutral', label: 'Upcoming' },
};

/** What a pair of sample pictures shows, for people who cannot see them. */
export const SCENE_LABELS: Record<WorkScene, string> = {
  floor: 'Office floor',
  washroom: 'Washroom',
  pantry: 'Pantry',
  room: 'Room',
  glass: 'Glass front',
};
