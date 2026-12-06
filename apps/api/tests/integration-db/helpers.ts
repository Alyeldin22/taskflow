import request from 'supertest';
import type { AuthResponse, ProjectDto, WorkspaceDto } from '@taskflow/shared';
import { createApp } from '../../src/app.js';
import { buildContainer } from '../../src/container.js';
import { prisma } from '../../src/lib/prisma.js';
import { createApiRouter } from '../../src/routes.js';

/** The real application wired to the real database — only the network is simulated. */
export function buildRealApp() {
  return createApp({ apiRouter: createApiRouter(buildContainer(prisma)), logRequests: false });
}

export type TestApp = ReturnType<typeof buildRealApp>;

export interface TestUser {
  id: string;
  email: string;
  token: string;
  /** Agent that keeps the refresh cookie between requests, like a browser. */
  agent: ReturnType<typeof request.agent>;
  auth: { Authorization: string };
}

let counter = 0;

export async function registerUser(app: TestApp, name = 'Test User'): Promise<TestUser> {
  counter += 1;
  const email = `user${counter}-${Date.now()}@example.com`;
  const agent = request.agent(app);
  const res = await agent
    .post('/api/v1/auth/register')
    .send({ name, email, password: 'Password123' })
    .expect(201);

  const body = res.body.data as AuthResponse;
  return {
    id: body.user.id,
    email,
    token: body.accessToken,
    agent,
    auth: { Authorization: `Bearer ${body.accessToken}` },
  };
}

export async function createWorkspace(app: TestApp, owner: TestUser, name = 'Acme') {
  const res = await request(app)
    .post('/api/v1/workspaces')
    .set(owner.auth)
    .send({ name })
    .expect(201);
  return res.body.data as WorkspaceDto;
}

export async function createProject(
  app: TestApp,
  user: TestUser,
  workspaceId: string,
  key = 'WEB',
) {
  const res = await request(app)
    .post(`/api/v1/workspaces/${workspaceId}/projects`)
    .set(user.auth)
    .send({ name: `Project ${key}`, key })
    .expect(201);
  return res.body.data as ProjectDto;
}

export async function addMember(
  app: TestApp,
  admin: TestUser,
  workspaceId: string,
  member: TestUser,
  role: 'ADMIN' | 'MEMBER' = 'MEMBER',
) {
  await request(app)
    .post(`/api/v1/workspaces/${workspaceId}/members`)
    .set(admin.auth)
    .send({ email: member.email, role })
    .expect(201);
}
