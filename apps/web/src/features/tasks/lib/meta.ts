import type { TaskPriority, TaskStatus } from '@taskflow/shared';
import type { BadgeTone } from '@/components/ui/badge';

export const STATUS_META: Record<TaskStatus, { label: string; dot: string }> = {
  TODO: { label: 'To do', dot: 'bg-slate-400' },
  IN_PROGRESS: { label: 'In progress', dot: 'bg-sky-500' },
  IN_REVIEW: { label: 'In review', dot: 'bg-amber-500' },
  DONE: { label: 'Done', dot: 'bg-emerald-500' },
};

export const PRIORITY_META: Record<TaskPriority, { label: string; tone: BadgeTone }> = {
  LOW: { label: 'Low', tone: 'slate' },
  MEDIUM: { label: 'Medium', tone: 'brand' },
  HIGH: { label: 'High', tone: 'orange' },
  URGENT: { label: 'Urgent', tone: 'red' },
};
