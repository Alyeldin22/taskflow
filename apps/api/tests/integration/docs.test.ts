import request from 'supertest';
import { Router } from 'express';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { buildOpenApiDocument } from '../../src/docs/openapi.js';

const app = createApp({ apiRouter: Router(), logRequests: false });

describe('API documentation', () => {
  it('serves a valid-looking OpenAPI 3.1 document', async () => {
    const res = await request(app).get('/api/openapi.json').expect(200);
    expect(res.body.openapi).toBe('3.1.0');
    expect(Object.keys(res.body.paths).length).toBeGreaterThan(15);
  });

  it('gives every operation a unique operationId and a success response', () => {
    const doc = buildOpenApiDocument();
    const ids: string[] = [];
    for (const methods of Object.values(doc.paths)) {
      for (const op of Object.values(methods) as Array<{
        operationId: string;
        responses: Record<string, unknown>;
      }>) {
        ids.push(op.operationId);
        expect(Object.keys(op.responses).some((code) => code.startsWith('2'))).toBe(true);
      }
    }
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('derives request bodies from the shared zod schemas', () => {
    const doc = buildOpenApiDocument();
    const register = doc.paths['/auth/register'].post as {
      requestBody: { content: { 'application/json': { schema: Record<string, unknown> } } };
    };
    const schema = register.requestBody.content['application/json'].schema;
    expect(schema).toMatchObject({ type: 'object' });
    expect(schema.required).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('serves the Swagger UI with a CSP scoped to the pinned CDN', async () => {
    const res = await request(app).get('/api/docs').expect(200);
    expect(res.text).toContain('swagger-ui');
    expect(res.headers['content-security-policy']).toContain('https://cdn.jsdelivr.net');
    expect(res.headers['content-security-policy']).not.toContain('unsafe-eval');
  });

  it('keeps the strict default CSP on other routes', async () => {
    const res = await request(app).get('/health').expect(200);
    expect(res.headers['content-security-policy']).not.toContain('cdn.jsdelivr.net');
  });
});
