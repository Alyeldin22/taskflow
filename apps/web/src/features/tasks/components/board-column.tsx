import { useCallback, type DragEvent, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import type { TaskDto, TaskStatus } from '@taskflow/shared';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { STATUS_META } from '../lib/meta';
import { TaskCard } from './task-card';

export interface DropTarget {
  status: TaskStatus;
  /** Insert before this task; null = end of column. */
  beforeTaskId: string | null;
}

interface BoardColumnProps {
  status: TaskStatus;
  tasks: TaskDto[];
  draggingId: string | null;
  dropTarget: DropTarget | null;
  onOpenTask: (taskId: string) => void;
  onAddTask: (status: TaskStatus) => void;
  onDragStart: (taskId: string) => void;
  onDragEnd: () => void;
  onDragOverTarget: (target: DropTarget) => void;
  onDrop: () => void;
}

const DropIndicator = () => <li aria-hidden className="bg-brand-500 h-1 rounded-full" />;

export function BoardColumn({
  status,
  tasks,
  draggingId,
  dropTarget,
  onOpenTask,
  onAddTask,
  onDragStart,
  onDragEnd,
  onDragOverTarget,
  onDrop,
}: BoardColumnProps) {
  const meta = STATUS_META[status];
  const isTarget = draggingId !== null && dropTarget?.status === status;

  /** Hovering a card: drop before it if over its top half, otherwise after it. */
  const handleDragOverCard = useCallback(
    (e: DragEvent<HTMLElement>, taskId: string) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      const before = e.clientY < rect.top + rect.height / 2;
      const index = tasks.findIndex((t) => t.id === taskId);
      const beforeTaskId = before ? taskId : (tasks[index + 1]?.id ?? null);
      onDragOverTarget({ status, beforeTaskId });
    },
    [tasks, status, onDragOverTarget],
  );

  return (
    <section
      aria-label={meta.label}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        // Over empty column space → append to the end.
        if (e.target === e.currentTarget) onDragOverTarget({ status, beforeTaskId: null });
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
      className={cn(
        'flex w-72 shrink-0 flex-col rounded-2xl bg-slate-100/80 p-3 transition-colors',
        isTarget && 'bg-brand-50 ring-brand-200 ring-2',
      )}
    >
      <header className="mb-3 flex items-center justify-between px-1">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <span className={cn('h-2 w-2 rounded-full', meta.dot)} aria-hidden />
          {meta.label}
          <span className="font-normal text-slate-400">{tasks.length}</span>
        </h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onAddTask(status)}
          aria-label={`Add task to ${meta.label}`}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </header>

      <ul
        className="flex min-h-24 flex-1 flex-col gap-2"
        onDragOver={(e) => {
          if (e.target === e.currentTarget) {
            e.preventDefault();
            onDragOverTarget({ status, beforeTaskId: null });
          }
        }}
      >
        {tasks.map((task) => (
          <FragmentWithIndicator
            key={task.id}
            show={isTarget && dropTarget?.beforeTaskId === task.id && draggingId !== task.id}
          >
            <TaskCard
              task={task}
              isDragging={draggingId === task.id}
              onOpen={onOpenTask}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              onDragOverCard={handleDragOverCard}
            />
          </FragmentWithIndicator>
        ))}
        {isTarget && dropTarget?.beforeTaskId === null && <DropIndicator />}
        {tasks.length === 0 && !isTarget && (
          <li className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-400">
            Drop tasks here
          </li>
        )}
      </ul>
    </section>
  );
}

function FragmentWithIndicator({ show, children }: { show: boolean; children: ReactNode }) {
  return (
    <>
      {show && <DropIndicator />}
      {children}
    </>
  );
}
