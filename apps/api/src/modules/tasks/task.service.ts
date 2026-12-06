import type {
  CreateTaskInput,
  ListTasksQuery,
  MoveTaskInput,
  PaginationMeta,
  TaskDto,
  UpdateTaskInput,
  WorkspaceRole,
} from '@taskflow/shared';
import { AppError } from '../../core/errors.js';
import { buildPaginationMeta } from '../../core/http.js';
import { AccessService } from '../access/access.service.js';
import type { MembershipRepository } from '../workspaces/membership.repository.js';
import type { ProjectService } from '../projects/project.service.js';
import type { TaskRepository, TaskWithRelations } from './task.repository.js';
import { toTaskDto } from './task.mapper.js';

export interface AuthorizedTask {
  task: TaskWithRelations;
  role: WorkspaceRole;
}

export class TaskService {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly projects: ProjectService,
    private readonly memberships: MembershipRepository,
    private readonly access: AccessService,
  ) {}

  /** Loads a task and verifies the caller belongs to its workspace. Used by comments too. */
  async getAuthorized(userId: string, taskId: string): Promise<AuthorizedTask> {
    const task = await this.tasks.findById(taskId);
    if (!task) throw AppError.notFound('Task');
    const role = await this.access.requireRole(userId, task.project.workspaceId);
    return { task, role };
  }

  async list(
    userId: string,
    projectId: string,
    query: ListTasksQuery,
  ): Promise<{ items: TaskDto[]; meta: PaginationMeta }> {
    await this.projects.getAuthorized(userId, projectId);

    const { page, limit, ...filters } = query;
    const { items, total } = await this.tasks.list(projectId, filters, {
      skip: (page - 1) * limit,
      take: limit,
    });

    return { items: items.map(toTaskDto), meta: buildPaginationMeta(page, limit, total) };
  }

  async get(userId: string, taskId: string): Promise<TaskDto> {
    const { task } = await this.getAuthorized(userId, taskId);
    return toTaskDto(task);
  }

  async create(userId: string, projectId: string, input: CreateTaskInput): Promise<TaskDto> {
    const project = await this.projects.getAuthorized(userId, projectId);
    if (project.archived) throw AppError.badRequest('Cannot add tasks to an archived project');

    await this.assertAssignable(project.workspaceId, input.assigneeId);

    const task = await this.tasks.create(projectId, userId, input);
    return toTaskDto(task);
  }

  async update(userId: string, taskId: string, input: UpdateTaskInput): Promise<TaskDto> {
    const { task } = await this.getAuthorized(userId, taskId);
    await this.assertAssignable(task.project.workspaceId, input.assigneeId);

    return toTaskDto(await this.tasks.update(taskId, input));
  }

  /** Board drag & drop: change column and/or order with a single-row update. */
  async move(userId: string, taskId: string, input: MoveTaskInput): Promise<TaskDto> {
    await this.getAuthorized(userId, taskId);
    return toTaskDto(
      await this.tasks.update(taskId, { status: input.status, position: input.position }),
    );
  }

  /** The reporter can delete their own task; admins can delete any task. */
  async delete(userId: string, taskId: string): Promise<void> {
    const { task, role } = await this.getAuthorized(userId, taskId);
    const canDelete = task.reporterId === userId || AccessService.hasAtLeast(role, 'ADMIN');
    if (!canDelete) throw AppError.forbidden('Only the reporter or an admin can delete this task');

    await this.tasks.delete(taskId);
  }

  /** Tasks can only be assigned to members of the same workspace. */
  private async assertAssignable(workspaceId: string, assigneeId: string | null | undefined) {
    if (!assigneeId) return;
    const membership = await this.memberships.find(assigneeId, workspaceId);
    if (!membership) throw AppError.badRequest('Assignee must be a member of this workspace');
  }
}
