import type { Request, Response } from 'express';
import {
  addMemberSchema,
  createWorkspaceSchema,
  updateMemberRoleSchema,
  updateWorkspaceSchema,
} from '@taskflow/shared';
import { created, currentUserId, noContent, ok, param, validate } from '../../core/http.js';
import type { WorkspaceService } from './workspace.service.js';

export class WorkspaceController {
  constructor(private readonly workspaces: WorkspaceService) {}

  list = async (req: Request, res: Response) => {
    return ok(res, await this.workspaces.list(currentUserId(req)));
  };

  get = async (req: Request, res: Response) => {
    return ok(res, await this.workspaces.get(currentUserId(req), param(req, 'workspaceId')));
  };

  create = async (req: Request, res: Response) => {
    const input = validate(createWorkspaceSchema, req.body);
    return created(res, await this.workspaces.create(currentUserId(req), input));
  };

  update = async (req: Request, res: Response) => {
    const input = validate(updateWorkspaceSchema, req.body);
    return ok(
      res,
      await this.workspaces.update(currentUserId(req), param(req, 'workspaceId'), input),
    );
  };

  remove = async (req: Request, res: Response) => {
    await this.workspaces.delete(currentUserId(req), param(req, 'workspaceId'));
    return noContent(res);
  };

  listMembers = async (req: Request, res: Response) => {
    return ok(
      res,
      await this.workspaces.listMembers(currentUserId(req), param(req, 'workspaceId')),
    );
  };

  addMember = async (req: Request, res: Response) => {
    const input = validate(addMemberSchema, req.body);
    return created(
      res,
      await this.workspaces.addMember(currentUserId(req), param(req, 'workspaceId'), input),
    );
  };

  updateMemberRole = async (req: Request, res: Response) => {
    const input = validate(updateMemberRoleSchema, req.body);
    return ok(
      res,
      await this.workspaces.updateMemberRole(
        currentUserId(req),
        param(req, 'workspaceId'),
        param(req, 'userId'),
        input,
      ),
    );
  };

  removeMember = async (req: Request, res: Response) => {
    await this.workspaces.removeMember(
      currentUserId(req),
      param(req, 'workspaceId'),
      param(req, 'userId'),
    );
    return noContent(res);
  };
}
