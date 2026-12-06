import { vi, type Mocked } from 'vitest';
import type { Membership, RefreshToken, User } from '@prisma/client';
import type { UserRepository } from '../../src/modules/users/user.repository.js';
import type { RefreshTokenRepository } from '../../src/modules/auth/refresh-token.repository.js';
import type { MembershipRepository } from '../../src/modules/workspaces/membership.repository.js';
import type { TaskRepository, TaskWithRelations } from '../../src/modules/tasks/task.repository.js';
import type { ProjectService } from '../../src/modules/projects/project.service.js';
import type { ProjectWithCount } from '../../src/modules/projects/project.repository.js';

/**
 * Builds a typed mock where every listed method of T is a vi.fn().
 * Tests stub only what they need with mockResolvedValue.
 */
function mockOf<T>(methods: Array<keyof T>): Mocked<T> {
  return Object.fromEntries(methods.map((m) => [m, vi.fn()])) as unknown as Mocked<T>;
}

export const fakeUserRepository = () =>
  mockOf<UserRepository>(['findById', 'findByEmail', 'create', 'update']);

export const fakeRefreshTokenRepository = () =>
  mockOf<RefreshTokenRepository>([
    'create',
    'findByHash',
    'revokeIfActive',
    'revokeFamily',
    'deleteExpired',
  ]);

export const fakeMembershipRepository = () =>
  mockOf<MembershipRepository>(['find', 'listByWorkspace', 'create', 'updateRole', 'delete']);

export const fakeTaskRepository = () =>
  mockOf<TaskRepository>(['list', 'findById', 'create', 'update', 'delete']);

export const fakeProjectService = () =>
  mockOf<ProjectService>(['getAuthorized', 'list', 'get', 'create', 'update', 'delete']);

// ── Fixtures ──────────────────────────────────────────────────────────────

const now = new Date('2026-01-01T00:00:00.000Z');

export function aUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    email: 'aly@example.com',
    name: 'Aly',
    passwordHash: 'hash',
    avatarUrl: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export function aRefreshToken(overrides: Partial<RefreshToken> = {}): RefreshToken {
  return {
    id: 'rt-1',
    tokenHash: 'hash',
    familyId: 'family-1',
    userId: 'user-1',
    expiresAt: new Date(Date.now() + 60_000),
    revokedAt: null,
    createdAt: now,
    userAgent: null,
    ...overrides,
  };
}

export function aMembership(overrides: Partial<Membership> = {}): Membership {
  return {
    userId: 'user-1',
    workspaceId: 'ws-1',
    role: 'MEMBER',
    createdAt: now,
    ...overrides,
  };
}

export function aProject(overrides: Partial<ProjectWithCount> = {}): ProjectWithCount {
  return {
    id: 'project-1',
    workspaceId: 'ws-1',
    name: 'Website',
    key: 'WEB',
    description: null,
    color: '#6366f1',
    archived: false,
    taskCounter: 0,
    createdAt: now,
    updatedAt: now,
    _count: { tasks: 0 },
    ...overrides,
  };
}

export function aTask(overrides: Partial<TaskWithRelations> = {}): TaskWithRelations {
  const reporter = { id: 'user-1', name: 'Aly', email: 'aly@example.com', avatarUrl: null };
  return {
    id: 'task-1',
    projectId: 'project-1',
    number: 1,
    title: 'Write tests',
    description: null,
    status: 'TODO',
    priority: 'MEDIUM',
    position: 1024,
    dueDate: null,
    assigneeId: null,
    reporterId: reporter.id,
    createdAt: now,
    updatedAt: now,
    assignee: null,
    reporter,
    project: { key: 'WEB', workspaceId: 'ws-1' },
    _count: { comments: 0 },
    ...overrides,
  };
}
