import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { MemberDto, WorkspaceDto } from '@taskflow/shared';
import { addMember, buildRealApp, createWorkspace, registerUser } from './helpers.js';

const app = buildRealApp();

describe('workspaces & permissions (real database)', () => {
  it('makes the creator the owner and lists only own workspaces', async () => {
    const owner = await registerUser(app);
    const stranger = await registerUser(app);
    const ws = await createWorkspace(app, owner, 'Acme Inc');

    expect(ws).toMatchObject({ name: 'Acme Inc', slug: 'acme-inc', role: 'OWNER', memberCount: 1 });

    const mine = await request(app).get('/api/v1/workspaces').set(owner.auth).expect(200);
    expect((mine.body.data as WorkspaceDto[]).map((w) => w.id)).toEqual([ws.id]);

    const theirs = await request(app).get('/api/v1/workspaces').set(stranger.auth).expect(200);
    expect(theirs.body.data).toEqual([]);
  });

  it('gives colliding names unique slugs', async () => {
    const a = await registerUser(app);
    const b = await registerUser(app);
    const first = await createWorkspace(app, a, 'Design');
    const second = await createWorkspace(app, b, 'Design');
    expect(first.slug).toBe('design');
    expect(second.slug).toMatch(/^design-[0-9a-f]{6}$/);
  });

  it('hides workspaces from non-members with 404', async () => {
    const owner = await registerUser(app);
    const stranger = await registerUser(app);
    const ws = await createWorkspace(app, owner);

    const res = await request(app)
      .get(`/api/v1/workspaces/${ws.id}`)
      .set(stranger.auth)
      .expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('enforces the role hierarchy on member management', async () => {
    const owner = await registerUser(app);
    const admin = await registerUser(app);
    const member = await registerUser(app);
    const outsider = await registerUser(app);
    const ws = await createWorkspace(app, owner);

    await addMember(app, owner, ws.id, admin, 'ADMIN');
    await addMember(app, admin, ws.id, member, 'MEMBER');

    // Members cannot invite.
    await request(app)
      .post(`/api/v1/workspaces/${ws.id}/members`)
      .set(member.auth)
      .send({ email: outsider.email })
      .expect(403);

    // Only the owner changes roles.
    await request(app)
      .patch(`/api/v1/workspaces/${ws.id}/members/${member.id}`)
      .set(admin.auth)
      .send({ role: 'ADMIN' })
      .expect(403);
    await request(app)
      .patch(`/api/v1/workspaces/${ws.id}/members/${member.id}`)
      .set(owner.auth)
      .send({ role: 'ADMIN' })
      .expect(200);

    // Nobody can remove the owner.
    await request(app)
      .delete(`/api/v1/workspaces/${ws.id}/members/${owner.id}`)
      .set(admin.auth)
      .expect(400);

    // Duplicate invite → 409.
    await request(app)
      .post(`/api/v1/workspaces/${ws.id}/members`)
      .set(owner.auth)
      .send({ email: admin.email })
      .expect(409);

    const members = await request(app)
      .get(`/api/v1/workspaces/${ws.id}/members`)
      .set(member.auth)
      .expect(200);
    expect((members.body.data as MemberDto[]).map((m) => m.role)).toEqual([
      'OWNER',
      'ADMIN',
      'ADMIN',
    ]);
  });

  it('lets a member leave but only the owner delete the workspace', async () => {
    const owner = await registerUser(app);
    const member = await registerUser(app);
    const ws = await createWorkspace(app, owner);
    await addMember(app, owner, ws.id, member);

    await request(app).delete(`/api/v1/workspaces/${ws.id}`).set(member.auth).expect(403);
    await request(app)
      .delete(`/api/v1/workspaces/${ws.id}/members/${member.id}`)
      .set(member.auth)
      .expect(204);
    await request(app).get(`/api/v1/workspaces/${ws.id}`).set(member.auth).expect(404);

    await request(app).delete(`/api/v1/workspaces/${ws.id}`).set(owner.auth).expect(204);
    await request(app).get(`/api/v1/workspaces/${ws.id}`).set(owner.auth).expect(404);
  });
});
