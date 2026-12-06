import type { PrismaClient } from '@prisma/client';
import { env } from './config/env.js';
import { authenticate } from './middlewares/authenticate.js';
import { UserRepository } from './modules/users/user.repository.js';
import { RefreshTokenRepository } from './modules/auth/refresh-token.repository.js';
import { TokenService } from './modules/auth/token.service.js';
import { AuthService } from './modules/auth/auth.service.js';
import { AuthController } from './modules/auth/auth.controller.js';
import { AccessService } from './modules/access/access.service.js';
import { MembershipRepository } from './modules/workspaces/membership.repository.js';
import { WorkspaceRepository } from './modules/workspaces/workspace.repository.js';
import { WorkspaceService } from './modules/workspaces/workspace.service.js';
import { WorkspaceController } from './modules/workspaces/workspace.controller.js';
import { ProjectRepository } from './modules/projects/project.repository.js';
import { ProjectService } from './modules/projects/project.service.js';
import { ProjectController } from './modules/projects/project.controller.js';
import { TaskRepository } from './modules/tasks/task.repository.js';
import { TaskService } from './modules/tasks/task.service.js';
import { TaskController } from './modules/tasks/task.controller.js';
import { CommentRepository } from './modules/comments/comment.repository.js';
import { CommentService } from './modules/comments/comment.service.js';
import { CommentController } from './modules/comments/comment.controller.js';

/**
 * Composition root: the only place where concrete implementations are wired together.
 * Services receive their dependencies through constructors, so they can be unit-tested
 * with in-memory fakes and never import Prisma directly.
 */
export function buildContainer(db: PrismaClient) {
  // Repositories
  const userRepository = new UserRepository(db);
  const refreshTokenRepository = new RefreshTokenRepository(db);
  const membershipRepository = new MembershipRepository(db);
  const workspaceRepository = new WorkspaceRepository(db);
  const projectRepository = new ProjectRepository(db);
  const taskRepository = new TaskRepository(db);
  const commentRepository = new CommentRepository(db);

  // Services
  const tokenService = new TokenService({
    accessSecret: env.JWT_ACCESS_SECRET,
    accessTtl: env.JWT_ACCESS_TTL,
    refreshTtlDays: env.REFRESH_TOKEN_TTL_DAYS,
  });
  const authService = new AuthService(userRepository, refreshTokenRepository, tokenService);
  const accessService = new AccessService(membershipRepository);
  const workspaceService = new WorkspaceService(
    workspaceRepository,
    membershipRepository,
    userRepository,
    accessService,
  );
  const projectService = new ProjectService(projectRepository, accessService);
  const taskService = new TaskService(
    taskRepository,
    projectService,
    membershipRepository,
    accessService,
  );
  const commentService = new CommentService(commentRepository, taskService);

  // HTTP
  const requireAuth = authenticate(tokenService);
  const authController = new AuthController(authService, {
    secure: env.COOKIE_SECURE,
    maxAgeMs: tokenService.refreshTtlMs,
  });

  return {
    requireAuth,
    cronSecret: env.CRON_SECRET,
    maintenance: {
      deleteExpiredRefreshTokens: () => refreshTokenRepository.deleteExpired(),
    },
    controllers: {
      auth: authController,
      workspaces: new WorkspaceController(workspaceService),
      projects: new ProjectController(projectService),
      tasks: new TaskController(taskService),
      comments: new CommentController(commentService),
    },
  };
}

export type Container = ReturnType<typeof buildContainer>;
