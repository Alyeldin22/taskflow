import type {
  CreateProjectInput,
  ProjectDto,
  UpdateProjectInput,
  WorkspaceRole,
} from '@taskflow/shared';
import { AppError } from '../../core/errors.js';
import type { AccessService } from '../access/access.service.js';
import type { ProjectRepository, ProjectWithCount } from './project.repository.js';
import { toProjectDto } from './project.mapper.js';

export class ProjectService {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly access: AccessService,
  ) {}

  /**
   * Loads a project and checks the caller's role in its workspace.
   * Other modules (tasks, comments) use this as their authorization entry point.
   */
  async getAuthorized(
    userId: string,
    projectId: string,
    minimum: WorkspaceRole = 'MEMBER',
  ): Promise<ProjectWithCount> {
    const project = await this.projects.findById(projectId);
    if (!project) throw AppError.notFound('Project');
    await this.access.requireRole(userId, project.workspaceId, minimum);
    return project;
  }

  async list(userId: string, workspaceId: string, includeArchived = false): Promise<ProjectDto[]> {
    await this.access.requireRole(userId, workspaceId);
    const projects = await this.projects.listByWorkspace(workspaceId, includeArchived);
    return projects.map(toProjectDto);
  }

  async get(userId: string, projectId: string): Promise<ProjectDto> {
    return toProjectDto(await this.getAuthorized(userId, projectId));
  }

  async create(
    userId: string,
    workspaceId: string,
    input: CreateProjectInput,
  ): Promise<ProjectDto> {
    await this.access.requireRole(userId, workspaceId, 'ADMIN');

    if (await this.projects.keyExists(workspaceId, input.key)) {
      throw AppError.conflict(`Project key "${input.key}" is already used in this workspace`);
    }

    const project = await this.projects.create({ workspaceId, ...input });
    return toProjectDto(project);
  }

  async update(userId: string, projectId: string, input: UpdateProjectInput): Promise<ProjectDto> {
    await this.getAuthorized(userId, projectId, 'ADMIN');
    return toProjectDto(await this.projects.update(projectId, input));
  }

  async delete(userId: string, projectId: string): Promise<void> {
    await this.getAuthorized(userId, projectId, 'ADMIN');
    await this.projects.delete(projectId);
  }
}
