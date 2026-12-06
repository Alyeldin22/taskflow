import type { Request, Response } from 'express';
import { createProjectSchema, updateProjectSchema } from '@taskflow/shared';
import { created, currentUserId, noContent, ok, param, validate } from '../../core/http.js';
import type { ProjectService } from './project.service.js';

export class ProjectController {
  constructor(private readonly projects: ProjectService) {}

  list = async (req: Request, res: Response) => {
    const includeArchived = req.query.archived === 'true';
    return ok(
      res,
      await this.projects.list(currentUserId(req), param(req, 'workspaceId'), includeArchived),
    );
  };

  create = async (req: Request, res: Response) => {
    const input = validate(createProjectSchema, req.body);
    return created(
      res,
      await this.projects.create(currentUserId(req), param(req, 'workspaceId'), input),
    );
  };

  get = async (req: Request, res: Response) => {
    return ok(res, await this.projects.get(currentUserId(req), param(req, 'projectId')));
  };

  update = async (req: Request, res: Response) => {
    const input = validate(updateProjectSchema, req.body);
    return ok(res, await this.projects.update(currentUserId(req), param(req, 'projectId'), input));
  };

  remove = async (req: Request, res: Response) => {
    await this.projects.delete(currentUserId(req), param(req, 'projectId'));
    return noContent(res);
  };
}
