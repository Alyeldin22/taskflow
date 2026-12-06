import { isAxiosError } from 'axios';
import type { ApiErrorBody } from '@taskflow/shared';

function apiErrorBody(error: unknown): ApiErrorBody['error'] | null {
  if (!isAxiosError(error)) return null;
  const body = error.response?.data as Partial<ApiErrorBody> | undefined;
  return body?.error ?? null;
}

/** Human-readable message for any thrown value. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  const apiError = apiErrorBody(error);
  if (apiError) {
    const firstDetail = apiError.details ? Object.values(apiError.details)[0]?.[0] : undefined;
    return firstDetail ?? apiError.message;
  }
  if (isAxiosError(error) && !error.response) return 'Network error — is the server running?';
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function getErrorStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}
