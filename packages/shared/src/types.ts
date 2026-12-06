import type { TaskPriority, TaskStatus, WorkspaceRole } from './enums.js';

/** Dates travel over the wire as ISO strings. */
type ISODate = string;

export interface UserDto {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: ISODate;
}

export type UserSummaryDto = Pick<UserDto, 'id' | 'name' | 'email' | 'avatarUrl'>;

export interface AuthResponse {
  user: UserDto;
  accessToken: string;
}

export interface WorkspaceDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  role: WorkspaceRole;
  memberCount: number;
  projectCount: number;
  createdAt: ISODate;
}

export interface MemberDto {
  user: UserSummaryDto;
  role: WorkspaceRole;
  joinedAt: ISODate;
}

export interface ProjectDto {
  id: string;
  workspaceId: string;
  name: string;
  key: string;
  description: string | null;
  color: string;
  archived: boolean;
  taskCount: number;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface TaskDto {
  id: string;
  projectId: string;
  /** Human-friendly id, e.g. "WEB-42". */
  identifier: string;
  number: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  position: number;
  dueDate: ISODate | null;
  assignee: UserSummaryDto | null;
  reporter: UserSummaryDto;
  commentCount: number;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface CommentDto {
  id: string;
  taskId: string;
  body: string;
  author: UserSummaryDto;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** Envelope for every successful API response. */
export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, string[]>;
    requestId?: string;
  };
}

export type ErrorCode =
  | 'BAD_REQUEST'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'TOO_MANY_REQUESTS'
  | 'INTERNAL_ERROR';
