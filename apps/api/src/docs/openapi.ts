import { z } from 'zod';
import {
  addMemberSchema,
  createCommentSchema,
  createProjectSchema,
  createTaskSchema,
  createWorkspaceSchema,
  loginSchema,
  moveTaskSchema,
  registerSchema,
  TASK_PRIORITIES,
  TASK_STATUSES,
  updateMemberRoleSchema,
  updateProfileSchema,
  updateProjectSchema,
  updateTaskSchema,
  updateWorkspaceSchema,
} from '@taskflow/shared';

/**
 * OpenAPI 3.1 document for the REST API.
 *
 * Request bodies are generated from the same Zod schemas the controllers validate with,
 * so the documentation cannot drift from the real validation rules.
 */

type JsonSchema = Record<string, unknown>;

const fromZod = (schema: z.ZodType): JsonSchema => {
  const { $schema: _ignored, ...rest } = z.toJSONSchema(schema, {
    io: 'input',
    unrepresentable: 'any',
  }) as JsonSchema;
  return rest;
};

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

const uuid = { type: 'string', format: 'uuid' };
const isoDate = { type: 'string', format: 'date-time' };

const success = (data: JsonSchema, withMeta = false): JsonSchema => ({
  type: 'object',
  required: ['success', 'data'],
  properties: {
    success: { const: true },
    data,
    ...(withMeta ? { meta: ref('PaginationMeta') } : {}),
  },
});

const json = (schema: JsonSchema) => ({ content: { 'application/json': { schema } } });

const errorResponses = (...codes: number[]) =>
  Object.fromEntries(codes.map((code) => [code, { $ref: `#/components/responses/Error${code}` }]));

interface OperationSpec {
  summary: string;
  tag: string;
  operationId: string;
  body?: z.ZodType;
  response?: JsonSchema;
  status?: number;
  errors?: number[];
  public?: boolean;
  params?: string[];
  query?: Array<{ name: string; schema: JsonSchema; description?: string }>;
  description?: string;
}

function operation(spec: OperationSpec) {
  const status = spec.status ?? 200;
  return {
    tags: [spec.tag],
    summary: spec.summary,
    operationId: spec.operationId,
    ...(spec.description ? { description: spec.description } : {}),
    ...(spec.public ? { security: [] } : {}),
    parameters: [
      ...(spec.params ?? []).map((name) => ({
        name,
        in: 'path',
        required: true,
        schema: uuid,
      })),
      ...(spec.query ?? []).map((q) => ({ in: 'query', required: false, ...q })),
    ],
    ...(spec.body ? { requestBody: { required: true, ...json(fromZod(spec.body)) } } : {}),
    responses: {
      [status]:
        status === 204
          ? { description: 'No content' }
          : { description: 'Success', ...json(spec.response ?? { type: 'object' }) },
      ...errorResponses(...(spec.errors ?? []), ...(spec.public ? [] : [401])),
    },
  };
}

const schemas = {
  UserSummary: {
    type: 'object',
    required: ['id', 'name', 'email', 'avatarUrl'],
    properties: {
      id: uuid,
      name: { type: 'string' },
      email: { type: 'string', format: 'email' },
      avatarUrl: { type: ['string', 'null'] },
    },
  },
  User: {
    allOf: [ref('UserSummary'), { type: 'object', properties: { createdAt: isoDate } }],
  },
  AuthResponse: {
    type: 'object',
    required: ['user', 'accessToken'],
    properties: {
      user: ref('User'),
      accessToken: { type: 'string', description: 'Short-lived JWT; send as Bearer token' },
    },
  },
  Role: { type: 'string', enum: ['OWNER', 'ADMIN', 'MEMBER'] },
  Workspace: {
    type: 'object',
    properties: {
      id: uuid,
      name: { type: 'string' },
      slug: { type: 'string' },
      description: { type: ['string', 'null'] },
      role: ref('Role'),
      memberCount: { type: 'integer' },
      projectCount: { type: 'integer' },
      createdAt: isoDate,
    },
  },
  Member: {
    type: 'object',
    properties: { user: ref('UserSummary'), role: ref('Role'), joinedAt: isoDate },
  },
  Project: {
    type: 'object',
    properties: {
      id: uuid,
      workspaceId: uuid,
      name: { type: 'string' },
      key: { type: 'string', example: 'WEB' },
      description: { type: ['string', 'null'] },
      color: { type: 'string', example: '#6366f1' },
      archived: { type: 'boolean' },
      taskCount: { type: 'integer' },
      createdAt: isoDate,
      updatedAt: isoDate,
    },
  },
  Task: {
    type: 'object',
    properties: {
      id: uuid,
      projectId: uuid,
      identifier: { type: 'string', example: 'WEB-42' },
      number: { type: 'integer' },
      title: { type: 'string' },
      description: { type: ['string', 'null'] },
      status: { type: 'string', enum: [...TASK_STATUSES] },
      priority: { type: 'string', enum: [...TASK_PRIORITIES] },
      position: { type: 'number', description: 'Fractional index within the column' },
      dueDate: { type: ['string', 'null'], format: 'date-time' },
      assignee: { oneOf: [ref('UserSummary'), { type: 'null' }] },
      reporter: ref('UserSummary'),
      commentCount: { type: 'integer' },
      createdAt: isoDate,
      updatedAt: isoDate,
    },
  },
  Comment: {
    type: 'object',
    properties: {
      id: uuid,
      taskId: uuid,
      body: { type: 'string' },
      author: ref('UserSummary'),
      createdAt: isoDate,
      updatedAt: isoDate,
    },
  },
  PaginationMeta: {
    type: 'object',
    properties: {
      page: { type: 'integer' },
      limit: { type: 'integer' },
      total: { type: 'integer' },
      totalPages: { type: 'integer' },
    },
  },
  Error: {
    type: 'object',
    required: ['success', 'error'],
    properties: {
      success: { const: false },
      error: {
        type: 'object',
        required: ['code', 'message'],
        properties: {
          code: {
            type: 'string',
            enum: [
              'BAD_REQUEST',
              'VALIDATION_ERROR',
              'UNAUTHORIZED',
              'FORBIDDEN',
              'NOT_FOUND',
              'CONFLICT',
              'TOO_MANY_REQUESTS',
              'INTERNAL_ERROR',
            ],
          },
          message: { type: 'string' },
          details: {
            type: 'object',
            additionalProperties: { type: 'array', items: { type: 'string' } },
            description: 'Field-level validation messages',
          },
          requestId: { type: 'string' },
        },
      },
    },
  },
};

const errorDescriptions: Record<number, string> = {
  400: 'Bad request',
  401: 'Missing or invalid access token',
  403: 'Insufficient workspace role',
  404: 'Not found (also returned for workspaces you are not a member of)',
  409: 'Conflict with an existing resource',
  422: 'Validation failed — see error.details',
};

const arrayOf = (name: string) => ({ type: 'array', items: ref(name) });

export function buildOpenApiDocument(serverUrl = '/api/v1') {
  return {
    openapi: '3.1.0',
    info: {
      title: 'TaskFlow API',
      version: '1.0.0',
      description:
        'REST API for TaskFlow. Authenticate with `POST /auth/login`, then send the returned ' +
        '`accessToken` as `Authorization: Bearer <token>`. The refresh token travels in an ' +
        'httpOnly cookie; call `POST /auth/refresh` to rotate it and get a new access token.',
    },
    servers: [{ url: serverUrl }],
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Auth' },
      { name: 'Workspaces' },
      { name: 'Members' },
      { name: 'Projects' },
      { name: 'Tasks' },
      { name: 'Comments' },
    ],
    paths: {
      '/auth/register': {
        post: operation({
          tag: 'Auth',
          operationId: 'register',
          summary: 'Create an account and start a session',
          public: true,
          body: registerSchema,
          status: 201,
          response: success(ref('AuthResponse')),
          errors: [409, 422],
        }),
      },
      '/auth/login': {
        post: operation({
          tag: 'Auth',
          operationId: 'login',
          summary: 'Log in and start a session',
          public: true,
          body: loginSchema,
          response: success(ref('AuthResponse')),
          errors: [401, 422],
        }),
      },
      '/auth/refresh': {
        post: operation({
          tag: 'Auth',
          operationId: 'refresh',
          summary: 'Rotate the refresh cookie and get a new access token',
          description:
            'Each refresh token works once. Replaying a used token revokes the whole session.',
          public: true,
          response: success(ref('AuthResponse')),
          errors: [401],
        }),
      },
      '/auth/logout': {
        post: operation({
          tag: 'Auth',
          operationId: 'logout',
          summary: 'Revoke the current session',
          public: true,
          status: 204,
        }),
      },
      '/auth/me': {
        get: operation({
          tag: 'Auth',
          operationId: 'getMe',
          summary: 'Current user',
          response: success(ref('User')),
        }),
        patch: operation({
          tag: 'Auth',
          operationId: 'updateMe',
          summary: 'Update profile',
          body: updateProfileSchema,
          response: success(ref('User')),
          errors: [422],
        }),
      },
      '/workspaces': {
        get: operation({
          tag: 'Workspaces',
          operationId: 'listWorkspaces',
          summary: 'Workspaces you belong to',
          response: success(arrayOf('Workspace')),
        }),
        post: operation({
          tag: 'Workspaces',
          operationId: 'createWorkspace',
          summary: 'Create a workspace (you become OWNER)',
          body: createWorkspaceSchema,
          status: 201,
          response: success(ref('Workspace')),
          errors: [422],
        }),
      },
      '/workspaces/{workspaceId}': {
        get: operation({
          tag: 'Workspaces',
          operationId: 'getWorkspace',
          summary: 'Get a workspace (member)',
          params: ['workspaceId'],
          response: success(ref('Workspace')),
          errors: [404],
        }),
        patch: operation({
          tag: 'Workspaces',
          operationId: 'updateWorkspace',
          summary: 'Update a workspace (admin)',
          params: ['workspaceId'],
          body: updateWorkspaceSchema,
          response: success(ref('Workspace')),
          errors: [403, 404, 422],
        }),
        delete: operation({
          tag: 'Workspaces',
          operationId: 'deleteWorkspace',
          summary: 'Delete a workspace and everything in it (owner)',
          params: ['workspaceId'],
          status: 204,
          errors: [403, 404],
        }),
      },
      '/workspaces/{workspaceId}/members': {
        get: operation({
          tag: 'Members',
          operationId: 'listMembers',
          summary: 'List members (member)',
          params: ['workspaceId'],
          response: success(arrayOf('Member')),
          errors: [404],
        }),
        post: operation({
          tag: 'Members',
          operationId: 'addMember',
          summary: 'Add a registered user by email (admin)',
          params: ['workspaceId'],
          body: addMemberSchema,
          status: 201,
          response: success(ref('Member')),
          errors: [403, 404, 409, 422],
        }),
      },
      '/workspaces/{workspaceId}/members/{userId}': {
        patch: operation({
          tag: 'Members',
          operationId: 'updateMemberRole',
          summary: "Change a member's role (owner)",
          params: ['workspaceId', 'userId'],
          body: updateMemberRoleSchema,
          response: success(ref('Member')),
          errors: [400, 403, 404, 422],
        }),
        delete: operation({
          tag: 'Members',
          operationId: 'removeMember',
          summary: 'Remove a member (admin) or leave (self)',
          params: ['workspaceId', 'userId'],
          status: 204,
          errors: [400, 403, 404],
        }),
      },
      '/workspaces/{workspaceId}/projects': {
        get: operation({
          tag: 'Projects',
          operationId: 'listProjects',
          summary: 'Projects in a workspace (member)',
          params: ['workspaceId'],
          query: [
            { name: 'archived', schema: { type: 'boolean' }, description: 'Include archived' },
          ],
          response: success(arrayOf('Project')),
          errors: [404],
        }),
        post: operation({
          tag: 'Projects',
          operationId: 'createProject',
          summary: 'Create a project (admin)',
          params: ['workspaceId'],
          body: createProjectSchema,
          status: 201,
          response: success(ref('Project')),
          errors: [403, 404, 409, 422],
        }),
      },
      '/projects/{projectId}': {
        get: operation({
          tag: 'Projects',
          operationId: 'getProject',
          summary: 'Get a project (member)',
          params: ['projectId'],
          response: success(ref('Project')),
          errors: [404],
        }),
        patch: operation({
          tag: 'Projects',
          operationId: 'updateProject',
          summary: 'Update or archive a project (admin)',
          params: ['projectId'],
          body: updateProjectSchema,
          response: success(ref('Project')),
          errors: [403, 404, 422],
        }),
        delete: operation({
          tag: 'Projects',
          operationId: 'deleteProject',
          summary: 'Delete a project and its tasks (admin)',
          params: ['projectId'],
          status: 204,
          errors: [403, 404],
        }),
      },
      '/projects/{projectId}/tasks': {
        get: operation({
          tag: 'Tasks',
          operationId: 'listTasks',
          summary: 'List tasks in board order, with filters (member)',
          params: ['projectId'],
          query: [
            { name: 'status', schema: { type: 'string', enum: [...TASK_STATUSES] } },
            { name: 'priority', schema: { type: 'string', enum: [...TASK_PRIORITIES] } },
            { name: 'assigneeId', schema: uuid },
            { name: 'search', schema: { type: 'string' }, description: 'Title/description' },
            { name: 'page', schema: { type: 'integer', minimum: 1, default: 1 } },
            { name: 'limit', schema: { type: 'integer', minimum: 1, maximum: 500, default: 200 } },
          ],
          response: success(arrayOf('Task'), true),
          errors: [404, 422],
        }),
        post: operation({
          tag: 'Tasks',
          operationId: 'createTask',
          summary: 'Create a task (member)',
          params: ['projectId'],
          body: createTaskSchema,
          status: 201,
          response: success(ref('Task')),
          errors: [400, 404, 422],
        }),
      },
      '/tasks/{taskId}': {
        get: operation({
          tag: 'Tasks',
          operationId: 'getTask',
          summary: 'Get a task (member)',
          params: ['taskId'],
          response: success(ref('Task')),
          errors: [404],
        }),
        patch: operation({
          tag: 'Tasks',
          operationId: 'updateTask',
          summary: 'Edit a task (member)',
          params: ['taskId'],
          body: updateTaskSchema,
          response: success(ref('Task')),
          errors: [400, 404, 422],
        }),
        delete: operation({
          tag: 'Tasks',
          operationId: 'deleteTask',
          summary: 'Delete a task (reporter or admin)',
          params: ['taskId'],
          status: 204,
          errors: [403, 404],
        }),
      },
      '/tasks/{taskId}/move': {
        patch: operation({
          tag: 'Tasks',
          operationId: 'moveTask',
          summary: 'Move a task on the board',
          description: 'Send the target column and the midpoint between the new neighbours.',
          params: ['taskId'],
          body: moveTaskSchema,
          response: success(ref('Task')),
          errors: [404, 422],
        }),
      },
      '/tasks/{taskId}/comments': {
        get: operation({
          tag: 'Comments',
          operationId: 'listComments',
          summary: 'Comments on a task (member)',
          params: ['taskId'],
          response: success(arrayOf('Comment')),
          errors: [404],
        }),
        post: operation({
          tag: 'Comments',
          operationId: 'addComment',
          summary: 'Add a comment (member)',
          params: ['taskId'],
          body: createCommentSchema,
          status: 201,
          response: success(ref('Comment')),
          errors: [404, 422],
        }),
      },
      '/comments/{commentId}': {
        delete: operation({
          tag: 'Comments',
          operationId: 'deleteComment',
          summary: 'Delete a comment (author or admin)',
          params: ['commentId'],
          status: 204,
          errors: [403, 404],
        }),
      },
    },
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas,
      responses: Object.fromEntries(
        Object.entries(errorDescriptions).map(([code, description]) => [
          `Error${code}`,
          { description, ...json(ref('Error')) },
        ]),
      ),
    },
  };
}
