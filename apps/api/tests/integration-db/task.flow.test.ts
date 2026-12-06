import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { CommentDto, TaskDto } from '@taskflow/shared';
import {
  addMember,
  buildRealApp,
  createProject,
  createWorkspace,
  registerUser,
  type TestUser,
} from './helpers.js';

const app = buildRealApp();

async function setup() {
  const owner = await registerUser(app, 'Owner');
  const member = await registerUser(app, 'Member');
  const ws = await createWorkspace(app, owner);
  await addMember(app, owner, ws.id, member);
  const project = await createProject(app, owner, ws.id, 'WEB');
  return { owner, member, ws, project };
}

async function createTask(user: TestUser, projectId: string, body: Record<string, unknown>) {
  const res = await request(app)
    .post(`/api/v1/projects/${projectId}/tasks`)
    .set(user.auth)
    .send(body)
    .expect(201);
  return res.body.data as TaskDto;
}

async function postComment(user: TestUser, taskId: string, body: string) {
  const res = await request(app)
    .post(`/api/v1/tasks/${taskId}/comments`)
    .set(user.auth)
    .send({ body })
    .expect(201);
  return res.body.data as CommentDto;
}

describe('projects, tasks & comments (real database)', () => {
  it('only admins create projects, and keys are unique per workspace', async () => {
    const { member, owner, ws } = await setup();

    await request(app)
      .post(`/api/v1/workspaces/${ws.id}/projects`)
      .set(member.auth)
      .send({ name: 'Nope', key: 'NOPE' })
      .expect(403);

    const dup = await request(app)
      .post(`/api/v1/workspaces/${ws.id}/projects`)
      .set(owner.auth)
      .send({ name: 'Again', key: 'web' })
      .expect(409);
    expect(dup.body.error.message).toContain('WEB');
  });

  it('numbers tasks sequentially even under concurrent creation', async () => {
    const { owner, project } = await setup();

    const tasks = await Promise.all(
      Array.from({ length: 10 }, (_, i) => createTask(owner, project.id, { title: `Task ${i}` })),
    );

    const numbers = tasks.map((t) => t.number).sort((a, b) => a - b);
    expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(new Set(tasks.map((t) => t.identifier)).size).toBe(10);
    expect(tasks.every((t) => t.identifier.startsWith('WEB-'))).toBe(true);
  });

  it('appends new tasks to the end of their column', async () => {
    const { owner, project } = await setup();
    const a = await createTask(owner, project.id, { title: 'A' });
    const b = await createTask(owner, project.id, { title: 'B' });
    const done = await createTask(owner, project.id, { title: 'C', status: 'DONE' });

    expect(b.position).toBeGreaterThan(a.position);
    expect(done.position).toBe(1024); // first card of an empty column
  });

  it('moves tasks across columns and returns them in board order', async () => {
    const { owner, project } = await setup();
    const a = await createTask(owner, project.id, { title: 'A' });
    const b = await createTask(owner, project.id, { title: 'B' });

    await request(app)
      .patch(`/api/v1/tasks/${b.id}/move`)
      .set(owner.auth)
      .send({ status: 'TODO', position: a.position / 2 })
      .expect(200);
    await request(app)
      .patch(`/api/v1/tasks/${a.id}/move`)
      .set(owner.auth)
      .send({ status: 'IN_PROGRESS', position: 1024 })
      .expect(200);

    const list = await request(app)
      .get(`/api/v1/projects/${project.id}/tasks`)
      .set(owner.auth)
      .expect(200);
    const tasks = list.body.data as TaskDto[];
    expect(tasks.map((t) => [t.title, t.status])).toEqual([
      ['B', 'TODO'],
      ['A', 'IN_PROGRESS'],
    ]);
  });

  it('filters by search, priority and assignee with pagination meta', async () => {
    const { owner, member, project } = await setup();
    await createTask(owner, project.id, { title: 'Fix login bug', priority: 'URGENT' });
    await createTask(owner, project.id, { title: 'Write docs', assigneeId: member.id });
    await createTask(owner, project.id, { title: 'Login page polish', priority: 'LOW' });

    const search = await request(app)
      .get(`/api/v1/projects/${project.id}/tasks`)
      .query({ search: 'LOGIN' })
      .set(owner.auth)
      .expect(200);
    expect(search.body.data).toHaveLength(2);
    expect(search.body.meta).toMatchObject({ total: 2, page: 1 });

    const urgent = await request(app)
      .get(`/api/v1/projects/${project.id}/tasks`)
      .query({ priority: 'URGENT' })
      .set(owner.auth)
      .expect(200);
    expect((urgent.body.data as TaskDto[]).map((t) => t.title)).toEqual(['Fix login bug']);

    const mine = await request(app)
      .get(`/api/v1/projects/${project.id}/tasks`)
      .query({ assigneeId: member.id })
      .set(member.auth)
      .expect(200);
    expect((mine.body.data as TaskDto[])[0]?.assignee?.id).toBe(member.id);

    await request(app)
      .get(`/api/v1/projects/${project.id}/tasks`)
      .query({ priority: 'WHATEVER' })
      .set(owner.auth)
      .expect(422);
  });

  it('rejects assignees from outside the workspace', async () => {
    const { owner, project } = await setup();
    const outsider = await registerUser(app);

    const res = await request(app)
      .post(`/api/v1/projects/${project.id}/tasks`)
      .set(owner.auth)
      .send({ title: 'X', assigneeId: outsider.id })
      .expect(400);
    expect(res.body.error.message).toBe('Assignee must be a member of this workspace');
  });

  it('keeps tasks private to the workspace', async () => {
    const { owner, project } = await setup();
    const outsider = await registerUser(app);
    const task = await createTask(owner, project.id, { title: 'Secret' });

    await request(app).get(`/api/v1/tasks/${task.id}`).set(outsider.auth).expect(404);
    await request(app)
      .get(`/api/v1/projects/${project.id}/tasks`)
      .set(outsider.auth)
      .expect(404);
  });

  it('handles comments with author/admin delete rules and counts', async () => {
    const { owner, member, project } = await setup();
    const task = await createTask(owner, project.id, { title: 'Discuss' });

    const ownerComment = await postComment(owner, task.id, 'First!');
    const memberComment = await postComment(member, task.id, 'Second');

    // Member cannot delete the owner's comment; owner (admin+) can delete anyone's.
    await request(app).delete(`/api/v1/comments/${ownerComment.id}`).set(member.auth).expect(403);
    await request(app).delete(`/api/v1/comments/${memberComment.id}`).set(owner.auth).expect(204);

    const detail = await request(app).get(`/api/v1/tasks/${task.id}`).set(owner.auth).expect(200);
    expect((detail.body.data as TaskDto).commentCount).toBe(1);
  });

  it('lets only the reporter or an admin delete a task, cascading comments', async () => {
    const { owner, member, project } = await setup();
    const ownersTask = await createTask(owner, project.id, { title: 'Owner task' });
    const membersTask = await createTask(member, project.id, { title: 'Member task' });
    await request(app)
      .post(`/api/v1/tasks/${membersTask.id}/comments`)
      .set(owner.auth)
      .send({ body: 'note' })
      .expect(201);

    await request(app).delete(`/api/v1/tasks/${ownersTask.id}`).set(member.auth).expect(403);
    await request(app).delete(`/api/v1/tasks/${membersTask.id}`).set(member.auth).expect(204);
    await request(app).get(`/api/v1/tasks/${membersTask.id}/comments`).set(owner.auth).expect(404);
  });

  it('refuses new tasks in archived projects', async () => {
    const { owner, project } = await setup();
    await request(app)
      .patch(`/api/v1/projects/${project.id}`)
      .set(owner.auth)
      .send({ archived: true })
      .expect(200);

    await request(app)
      .post(`/api/v1/projects/${project.id}/tasks`)
      .set(owner.auth)
      .send({ title: 'Too late' })
      .expect(400);
  });
});
