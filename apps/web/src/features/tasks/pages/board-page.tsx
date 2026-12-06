import { useCallback, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { Plus } from 'lucide-react';
import type { TaskStatus } from '@taskflow/shared';
import { Button } from '@/components/ui/button';
import { ErrorState, Spinner } from '@/components/ui/feedback';
import { useProject } from '@/features/projects/hooks';
import { useMembers } from '@/features/workspaces/hooks';
import { Board } from '../components/board';
import { BoardFilters } from '../components/board-filters';
import { CreateTaskDialog } from '../components/create-task-dialog';
import { TaskDrawer } from '../components/task-drawer';
import { useTasks } from '../hooks';
import { useApiFilters, useBoardFilters } from '../use-board-filters';

export default function BoardPage() {
  const { workspaceId = '', projectId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [createIn, setCreateIn] = useState<TaskStatus | null>(null);

  const project = useProject(projectId);
  const members = useMembers(workspaceId);
  const filters = useBoardFilters();
  const apiFilters = useApiFilters(filters.state, filters.userId);
  const tasks = useTasks(projectId, apiFilters);

  /** The open task lives in the URL (?task=id), so it can be linked and survives reloads. */
  const openTask = useCallback(
    (taskId: string) =>
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('task', taskId);
        return next;
      }),
    [setSearchParams],
  );

  const closeTask = useCallback(
    () =>
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.delete('task');
        return next;
      }),
    [setSearchParams],
  );

  if (project.isPending) return <Spinner />;
  if (project.error)
    return (
      <div className="p-8">
        <ErrorState error={project.error} />
      </div>
    );

  return (
    <div className="flex h-full flex-col">
      <header className="flex flex-wrap items-center justify-between gap-4 px-6 pt-6 pb-4 lg:px-8">
        <div className="flex items-center gap-3">
          <span
            className="h-9 w-9 rounded-lg"
            style={{ backgroundColor: project.data.color }}
            aria-hidden
          />
          <div>
            <h1 className="text-xl font-bold tracking-tight">{project.data.name}</h1>
            <p className="font-mono text-xs text-slate-500">{project.data.key}</p>
          </div>
        </div>
        <Button onClick={() => setCreateIn('TODO')} disabled={project.data.archived}>
          <Plus className="h-4 w-4" aria-hidden />
          New task
        </Button>
      </header>

      <BoardFilters
        state={filters.state}
        members={members.data}
        isActive={filters.isActive}
        onChange={filters.setFilter}
        onClear={filters.clear}
      />

      <div className="min-h-0 flex-1">
        {tasks.isPending ? (
          <Spinner />
        ) : tasks.error ? (
          <div className="px-8">
            <ErrorState error={tasks.error} onRetry={() => void tasks.refetch()} />
          </div>
        ) : (
          <Board
            projectId={projectId}
            tasks={tasks.data}
            onOpenTask={openTask}
            onAddTask={setCreateIn}
          />
        )}
      </div>

      <CreateTaskDialog
        projectId={projectId}
        workspaceId={workspaceId}
        initialStatus={createIn}
        onClose={() => setCreateIn(null)}
      />

      <TaskDrawer
        taskId={searchParams.get('task')}
        projectId={projectId}
        workspaceId={workspaceId}
        boardTasks={tasks.data ?? []}
        onClose={closeTask}
      />
    </div>
  );
}
