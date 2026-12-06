import { TASK_STATUSES, type TaskDto, type TaskStatus } from '@taskflow/shared';

export const POSITION_STEP = 1024;

export type BoardColumns = Record<TaskStatus, TaskDto[]>;

/** Splits tasks into board columns, each sorted by position. */
export function groupByStatus(tasks: TaskDto[]): BoardColumns {
  const columns = Object.fromEntries(
    TASK_STATUSES.map((s) => [s, [] as TaskDto[]]),
  ) as BoardColumns;
  for (const task of tasks) columns[task.status].push(task);
  for (const status of TASK_STATUSES) columns[status].sort((a, b) => a.position - b.position);
  return columns;
}

/**
 * Fractional indexing: a position strictly between two neighbours.
 * Lets the client reorder with one PATCH instead of renumbering the column.
 */
export function positionBetween(before?: number, after?: number): number {
  if (before === undefined && after === undefined) return POSITION_STEP;
  if (before === undefined) return after! / 2;
  if (after === undefined) return before + POSITION_STEP;
  return (before + after) / 2;
}

/**
 * Position for dropping `taskId` into `column` at `index`
 * (index counts cards *without* the dragged one).
 */
export function dropPosition(column: TaskDto[], taskId: string, index: number): number {
  const others = column.filter((t) => t.id !== taskId);
  const clamped = Math.max(0, Math.min(index, others.length));
  return positionBetween(others[clamped - 1]?.position, others[clamped]?.position);
}

/** Position that appends to the end of a column. */
export function endOfColumn(column: TaskDto[], excludeId?: string): number {
  const others = column.filter((t) => t.id !== excludeId);
  return positionBetween(others.at(-1)?.position, undefined);
}
