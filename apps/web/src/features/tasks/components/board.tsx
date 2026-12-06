import { useCallback, useMemo, useState } from 'react';
import { TASK_STATUSES, type TaskDto, type TaskStatus } from '@taskflow/shared';
import { useMoveTask } from '../hooks';
import { dropPosition, groupByStatus } from '../lib/board';
import { BoardColumn, type DropTarget } from './board-column';

interface BoardProps {
  projectId: string;
  tasks: TaskDto[];
  onOpenTask: (taskId: string) => void;
  onAddTask: (status: TaskStatus) => void;
}

/**
 * Kanban board using native HTML5 drag & drop (no extra dependency).
 * Board state lives in the React Query cache; local state only tracks the drag gesture.
 */
export function Board({ projectId, tasks, onOpenTask, onAddTask }: BoardProps) {
  const columns = useMemo(() => groupByStatus(tasks), [tasks]);
  const moveTask = useMoveTask(projectId);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  const reset = useCallback(() => {
    setDraggingId(null);
    setDropTarget(null);
  }, []);

  const handleDragOverTarget = useCallback((target: DropTarget) => {
    setDropTarget((prev) =>
      prev?.status === target.status && prev.beforeTaskId === target.beforeTaskId ? prev : target,
    );
  }, []);

  const handleDrop = () => {
    if (!draggingId || !dropTarget) return reset();

    const column = columns[dropTarget.status];
    const others = column.filter((t) => t.id !== draggingId);
    const index =
      dropTarget.beforeTaskId === null
        ? others.length
        : others.findIndex((t) => t.id === dropTarget.beforeTaskId);

    const dragged = tasks.find((t) => t.id === draggingId);
    const position = dropPosition(column, draggingId, index === -1 ? others.length : index);

    // Skip no-op drops (same column, same spot).
    const unchanged =
      dragged?.status === dropTarget.status &&
      column.findIndex((t) => t.id === draggingId) === (index === -1 ? others.length : index);

    if (!unchanged) {
      moveTask.mutate({ taskId: draggingId, input: { status: dropTarget.status, position } });
    }
    reset();
  };

  return (
    <div className="flex h-full gap-4 overflow-x-auto px-6 pb-6 lg:px-8">
      {TASK_STATUSES.map((status) => (
        <BoardColumn
          key={status}
          status={status}
          tasks={columns[status]}
          draggingId={draggingId}
          dropTarget={dropTarget}
          onOpenTask={onOpenTask}
          onAddTask={onAddTask}
          onDragStart={setDraggingId}
          onDragEnd={reset}
          onDragOverTarget={handleDragOverTarget}
          onDrop={handleDrop}
        />
      ))}
    </div>
  );
}
