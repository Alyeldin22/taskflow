import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import type { CreateTaskInput, MoveTaskInput, TaskDto, UpdateTaskInput } from '@taskflow/shared';
import { keys } from '@/lib/query-keys';
import { tasksApi, type TaskFilters } from './api';

export function useTasks(projectId: string, filters: TaskFilters) {
  return useQuery({
    queryKey: keys.tasks.list(projectId, filters),
    queryFn: () => tasksApi.list(projectId, filters),
    // Keep the board on screen while a new filter combination loads.
    placeholderData: keepPreviousData,
  });
}

export function useTask(taskId: string | null) {
  return useQuery({
    queryKey: keys.tasks.detail(taskId ?? ''),
    queryFn: () => tasksApi.get(taskId!),
    enabled: Boolean(taskId),
  });
}

/** Applies a change to a task in every cached board list of the project (all filter variants). */
function patchTaskInLists(
  qc: QueryClient,
  projectId: string,
  taskId: string,
  patch: (task: TaskDto) => TaskDto,
) {
  qc.setQueriesData<TaskDto[]>({ queryKey: keys.tasks.all(projectId) }, (list) =>
    list?.map((t) => (t.id === taskId ? patch(t) : t)),
  );
}

function syncTask(qc: QueryClient, task: TaskDto) {
  qc.setQueryData(keys.tasks.detail(task.id), task);
  patchTaskInLists(qc, task.projectId, task.id, () => task);
}

export function useCreateTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskInput) => tasksApi.create(projectId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.tasks.all(projectId) }),
    meta: { successMessage: 'Task created' },
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: UpdateTaskInput }) =>
      tasksApi.update(taskId, input),
    onSuccess: (task) => syncTask(qc, task),
  });
}

/**
 * Optimistic move: the card jumps immediately; on failure the board is
 * rolled back to the snapshot, and either way it is re-synced with the server.
 */
export function useMoveTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: MoveTaskInput }) =>
      tasksApi.move(taskId, input),
    onMutate: async ({ taskId, input }) => {
      await qc.cancelQueries({ queryKey: keys.tasks.all(projectId) });
      const snapshot = qc.getQueriesData<TaskDto[]>({ queryKey: keys.tasks.all(projectId) });
      patchTaskInLists(qc, projectId, taskId, (t) => ({ ...t, ...input }));
      return { snapshot };
    },
    onError: (_err, _vars, context) => {
      context?.snapshot.forEach(([key, data]) => qc.setQueryData(key, data));
    },
    onSuccess: (task) => qc.setQueryData(keys.tasks.detail(task.id), task),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.tasks.all(projectId) }),
  });
}

export function useDeleteTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => tasksApi.remove(taskId),
    onSuccess: (_data, taskId) => {
      qc.removeQueries({ queryKey: keys.tasks.detail(taskId) });
      return qc.invalidateQueries({ queryKey: keys.tasks.all(projectId) });
    },
    meta: { successMessage: 'Task deleted' },
  });
}

// ── Comments ─────────────────────────────────────────────────────────────────

export function useComments(taskId: string) {
  return useQuery({
    queryKey: keys.tasks.comments(taskId),
    queryFn: () => tasksApi.comments(taskId),
  });
}

export function useAddComment(taskId: string, projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => tasksApi.addComment(taskId, { body }),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: keys.tasks.comments(taskId) }),
        qc.invalidateQueries({ queryKey: keys.tasks.all(projectId) }),
      ]),
  });
}

export function useDeleteComment(taskId: string, projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => tasksApi.removeComment(commentId),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: keys.tasks.comments(taskId) }),
        qc.invalidateQueries({ queryKey: keys.tasks.all(projectId) }),
      ]),
  });
}
