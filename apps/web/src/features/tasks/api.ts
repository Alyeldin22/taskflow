import type {
  CommentDto,
  CreateCommentInput,
  CreateTaskInput,
  ListTasksQuery,
  MoveTaskInput,
  TaskDto,
  UpdateTaskInput,
} from '@taskflow/shared';
import { api, unwrap } from '@/lib/api/client';

export type TaskFilters = Partial<Pick<ListTasksQuery, 'search' | 'priority' | 'assigneeId'>>;

export const tasksApi = {
  list: (projectId: string, filters: TaskFilters) =>
    unwrap<TaskDto[]>(
      api.get(`/projects/${projectId}/tasks`, { params: { ...filters, limit: 500 } }),
    ),
  get: (taskId: string) => unwrap<TaskDto>(api.get(`/tasks/${taskId}`)),
  create: (projectId: string, input: CreateTaskInput) =>
    unwrap<TaskDto>(api.post(`/projects/${projectId}/tasks`, input)),
  update: (taskId: string, input: UpdateTaskInput) =>
    unwrap<TaskDto>(api.patch(`/tasks/${taskId}`, input)),
  move: (taskId: string, input: MoveTaskInput) =>
    unwrap<TaskDto>(api.patch(`/tasks/${taskId}/move`, input)),
  remove: (taskId: string) => api.delete(`/tasks/${taskId}`),

  comments: (taskId: string) => unwrap<CommentDto[]>(api.get(`/tasks/${taskId}/comments`)),
  addComment: (taskId: string, input: CreateCommentInput) =>
    unwrap<CommentDto>(api.post(`/tasks/${taskId}/comments`, input)),
  removeComment: (commentId: string) => api.delete(`/comments/${commentId}`),
};
