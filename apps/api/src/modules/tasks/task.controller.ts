import type { Request, Response } from 'express';
import {
  createTaskSchema,
  listTasksQuerySchema,
  moveTaskSchema,
  updateTaskSchema,
} from '@taskflow/shared';
import { created, currentUserId, noContent, ok, param, validate } from '../../core/http.js';
import type { TaskService } from './task.service.js';

export class TaskController {
  constructor(private readonly tasks: TaskService) {}

  list = async (req: Request, res: Response) => {
    const query = validate(listTasksQuerySchema, req.query);
    const { items, meta } = await this.tasks.list(
      currentUserId(req),
      param(req, 'projectId'),
      query,
    );
    return ok(res, items, meta);
  };

  create = async (req: Request, res: Response) => {
    const input = validate(createTaskSchema, req.body);
    return created(
      res,
      await this.tasks.create(currentUserId(req), param(req, 'projectId'), input),
    );
  };

  get = async (req: Request, res: Response) => {
    return ok(res, await this.tasks.get(currentUserId(req), param(req, 'taskId')));
  };

  update = async (req: Request, res: Response) => {
    const input = validate(updateTaskSchema, req.body);
    return ok(res, await this.tasks.update(currentUserId(req), param(req, 'taskId'), input));
  };

  move = async (req: Request, res: Response) => {
    const input = validate(moveTaskSchema, req.body);
    return ok(res, await this.tasks.move(currentUserId(req), param(req, 'taskId'), input));
  };

  remove = async (req: Request, res: Response) => {
    await this.tasks.delete(currentUserId(req), param(req, 'taskId'));
    return noContent(res);
  };
}
