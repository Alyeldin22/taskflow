import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { prisma } from '../../src/lib/prisma.js';
import { buildRealApp, registerUser } from './helpers.js';

const app = buildRealApp();

function refreshCookie(res: request.Response): string {
  const cookies = ([] as string[]).concat(res.headers['set-cookie'] ?? []);
  const cookie = cookies.find((c) => c.startsWith('tf_refresh='));
  if (!cookie) throw new Error('No refresh cookie set');
  return cookie.split(';')[0]!;
}

describe('auth flow (real database)', () => {
  it('registers, stores only a hashed password and returns the profile', async () => {
    const user = await registerUser(app, 'Aly');

    const me = await request(app).get('/api/v1/auth/me').set(user.auth).expect(200);
    expect(me.body.data).toMatchObject({ id: user.id, name: 'Aly', email: user.email });
    expect(me.body.data).not.toHaveProperty('passwordHash');

    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(row.passwordHash).toMatch(/^\$2[aby]\$12\$/);
  });

  it('sets a hardened refresh cookie', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Cookie', email: 'cookie@example.com', password: 'Password123' })
      .expect(201);

    const raw = ([] as string[]).concat(res.headers['set-cookie'] ?? []).join(';');
    expect(raw).toMatch(/HttpOnly/i);
    expect(raw).toMatch(/SameSite=Strict/i);
    expect(raw).toMatch(/Path=\/api\/v1\/auth/);
  });

  it('rejects duplicate emails regardless of case', async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'A', email: 'Dup@Example.com', password: 'Password123' })
      .expect(201);
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'B', email: 'dup@example.com', password: 'Password123' })
      .expect(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('logs in and rejects bad credentials with a generic message', async () => {
    const user = await registerUser(app);
    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'Password123' })
      .expect(200);

    const wrong = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'Nope12345' })
      .expect(401);
    const unknown = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'ghost@example.com', password: 'Password123' })
      .expect(401);
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  it('rotates refresh tokens and revokes the family when an old one is replayed', async () => {
    const register = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Rot', email: 'rotate@example.com', password: 'Password123' })
      .expect(201);
    const first = refreshCookie(register);

    // Legit refresh: new token issued, old one revoked.
    const refreshed = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', first)
      .expect(200);
    const second = refreshCookie(refreshed);
    expect(second).not.toBe(first);
    expect(refreshed.body.data.accessToken).toEqual(expect.any(String));

    // Attacker replays the stolen first token → rejected…
    const replay = await request(app).post('/api/v1/auth/refresh').set('Cookie', first).expect(401);
    expect(replay.body.error.message).toBe('Refresh token reuse detected');

    // …and the legitimate user's current token is revoked too.
    await request(app).post('/api/v1/auth/refresh').set('Cookie', second).expect(401);

    const active = await prisma.refreshToken.count({ where: { revokedAt: null } });
    expect(active).toBe(0);
  });

  it('logout revokes the session', async () => {
    const register = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Out', email: 'logout@example.com', password: 'Password123' })
      .expect(201);
    const cookie = refreshCookie(register);

    await request(app).post('/api/v1/auth/logout').set('Cookie', cookie).expect(204);
    await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie).expect(401);
  });

  it('protects routes without a valid access token', async () => {
    await request(app).get('/api/v1/workspaces').expect(401);
    await request(app)
      .get('/api/v1/workspaces')
      .set('Authorization', 'Bearer not-a-jwt')
      .expect(401);
  });
});
