import { memo, type DragEvent } from 'react';
import { format, isPast, isToday } from 'date-fns';
import { CalendarDays, MessageSquare } from 'lucide-react';
import type { TaskDto } from '@taskflow/shared';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { PRIORITY_META } from '../lib/meta';

export const DRAG_MIME = 'application/x-taskflow-task';

interface TaskCardProps {
  task: TaskDto;
  isDragging: boolean;
  onOpen: (taskId: string) => void;
  onDragStart: (taskId: string) => void;
  onDragEnd: () => void;
  onDragOverCard: (e: DragEvent<HTMLElement>, taskId: string) => void;
}

function TaskCardComponent({
  task,
  isDragging,
  onOpen,
  onDragStart,
  onDragEnd,
  onDragOverCard,
}: TaskCardProps) {
  const priority = PRIORITY_META[task.priority];
  const due = task.dueDate ? new Date(task.dueDate) : null;
  const overdue = due && task.status !== 'DONE' && isPast(due) && !isToday(due);

  return (
    <li
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(DRAG_MIME, task.id);
        e.dataTransfer.effectAllowed = 'move';
        onDragStart(task.id);
      }}
      onDragEnd={onDragEnd}
      onDragOver={(e) => onDragOverCard(e, task.id)}
      className={cn(
        'cursor-grab rounded-xl border border-slate-200 bg-white shadow-sm transition active:cursor-grabbing',
        'hover:border-slate-300 hover:shadow-md',
        isDragging && 'opacity-40',
      )}
    >
      <button
        type="button"
        onClick={() => onOpen(task.id)}
        className="block w-full p-3 text-left"
        aria-label={`${task.identifier}: ${task.title}`}
      >
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-medium text-slate-400">
            {task.identifier}
          </span>
          <Badge tone={priority.tone}>{priority.label}</Badge>
        </div>
        <p className="line-clamp-3 text-sm font-medium text-slate-800">{task.title}</p>

        <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
          {due && (
            <span className={cn('flex items-center gap-1', overdue && 'font-medium text-red-600')}>
              <CalendarDays className="h-3.5 w-3.5" aria-hidden />
              {format(due, 'MMM d')}
            </span>
          )}
          {task.commentCount > 0 && (
            <span className="flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5" aria-hidden />
              {task.commentCount}
            </span>
          )}
          <span className="ml-auto">
            {task.assignee && <Avatar user={task.assignee} size="sm" />}
          </span>
        </div>
      </button>
    </li>
  );
}

/** Memoized: dragging re-renders the board often, unchanged cards should not re-render. */
export const TaskCard = memo(TaskCardComponent);
