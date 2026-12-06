import { beforeEach, describe, expect, it } from 'vitest';
import { TaskService } from '../../src/modules/tasks/task.service.js';
import { AccessService } from '../../src/modules/access/access.service.js';
import {
  aMembership,
  aProject,
  aTask,
  fakeMembershipRepository,
  fakeProjectService,
  fakeTaskRepository,
} from '../helpers/fakes.js';

describe('TaskService', () => {
  let tasks: ReturnType<typeof fakeTaskRepository>;
  let projects: ReturnType<typeof fakeProjectService>;
  let memberships: ReturnType<typeof fakeMembershipRepository>;
  let service: TaskService;

  beforeEach(() => {
    tasks = fakeTaskRepository();
    projects = fakeProjectService();
    memberships = fakeMembershipRepository();
    service = new TaskService(tasks, projects, memberships, new AccessService(memberships));
  });

  describe('create', () => {
    const input = { title: 'New task', status: 'TODO', priority: 'MEDIUM' } as const;

    it('refuses to add tasks to archived projects', async () => {
      projects.getAuthorized.mockResolvedValue(aProject({ archived: true }));
      await expect(service.create('user-1', 'project-1', input)).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(tasks.create).not.toHaveBeenCalled();
    });

    it('refuses assignees outside the workspace', async () => {
      projects.getAuthorized.mockResolvedValue(aProject());
      memberships.find.mockResolvedValue(null);

      await expect(
        service.create('user-1', 'project-1', { ...input, assigneeId: 'stranger' }),
      ).rejects.toMatchObject({ message: 'Assignee must be a member of this workspace' });
    });

    it('creates the task and maps the identifier', async () => {
      projects.getAuthorized.mockResolvedValue(aProject());
      tasks.create.mockResolvedValue(aTask({ number: 7 }));

      const dto = await service.create('user-1', 'project-1', input);

      expect(tasks.create).toHaveBeenCalledWith('project-1', 'user-1', input);
      expect(dto.identifier).toBe('WEB-7');
    });
  });

  describe('delete', () => {
    it('lets the reporter delete their task', async () => {
      tasks.findById.mockResolvedValue(aTask({ reporterId: 'user-1' }));
      memberships.find.mockResolvedValue(aMembership({ role: 'MEMBER' }));

      await service.delete('user-1', 'task-1');
      expect(tasks.delete).toHaveBeenCalledWith('task-1');
    });

    it('lets an admin delete any task', async () => {
      tasks.findById.mockResolvedValue(aTask({ reporterId: 'someone-else' }));
      memberships.find.mockResolvedValue(aMembership({ role: 'ADMIN' }));

      await service.delete('user-1', 'task-1');
      expect(tasks.delete).toHaveBeenCalled();
    });

    it('forbids other members', async () => {
      tasks.findById.mockResolvedValue(aTask({ reporterId: 'someone-else' }));
      memberships.find.mockResolvedValue(aMembership({ role: 'MEMBER' }));

      await expect(service.delete('user-1', 'task-1')).rejects.toMatchObject({ statusCode: 403 });
      expect(tasks.delete).not.toHaveBeenCalled();
    });
  });

  it('computes pagination from page and limit', async () => {
    projects.getAuthorized.mockResolvedValue(aProject());
    tasks.list.mockResolvedValue({ items: [aTask()], total: 45 });

    const { meta } = await service.list('user-1', 'project-1', { page: 2, limit: 20 });

    expect(tasks.list).toHaveBeenCalledWith('project-1', {}, { skip: 20, take: 20 });
    expect(meta).toEqual({ page: 2, limit: 20, total: 45, totalPages: 3 });
  });
});
