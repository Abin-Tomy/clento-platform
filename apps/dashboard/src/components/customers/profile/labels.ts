import type { ChipVariant } from '@/components/ui/Chip';
import type { SuggestionState, TaskStatus } from '@/types/customerApp';

export const TASK_CHIP: Record<TaskStatus, ChipVariant> = {
  pending: 'neutral',
  'in-progress': 'accent',
  completed: 'success',
  overdue: 'danger',
};

export const SUGGESTION_CHIP: Record<SuggestionState, { variant: ChipVariant; label: string }> = {
  new: { variant: 'accent', label: 'Not yet' },
  more: { variant: 'warning', label: 'Needs more' },
  have: { variant: 'success', label: 'Has enough' },
};
