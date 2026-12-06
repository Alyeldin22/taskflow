import type { Request, Response } from 'express';
import type { ApiSuccess, PaginationMeta } from '@taskflow/shared';
import type { z } from 'zod';
import { AppError } from './errors.js';

/** Parses untrusted input with a zod schema, throwing a 422 with field-level details. */
export function validate<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;

  const details: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_root';
    (details[key] ??= []).push(issue.message);
  }
  throw AppError.validation(details);
}

/** Returns the authenticated user or throws — use only behind `authenticate`. */
export function currentUserId(req: Request): string {
  if (!req.user) throw AppError.unauthorized();
  return req.user.id;
}

/** Reads a required route param as a string. */
export function param(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== 'string' || value.length === 0) {
    throw AppError.badRequest(`Missing route parameter: ${name}`);
  }
  return value;
}

/*
 * Response helpers return void on purpose: Express 5 types handlers as
 * `void | Promise<void>`, so controllers can `return ok(...)` without type errors.
 */
export function ok<T>(res: Response, data: T, meta?: PaginationMeta, status = 200): void {
  const body: ApiSuccess<T> = meta ? { success: true, data, meta } : { success: true, data };
  res.status(status).json(body);
}

export function created<T>(res: Response, data: T): void {
  ok(res, data, undefined, 201);
}

export function noContent(res: Response): void {
  res.status(204).end();
}

export function buildPaginationMeta(page: number, limit: number, total: number): PaginationMeta {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}
