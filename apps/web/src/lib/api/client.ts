import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiSuccess, AuthResponse } from '@taskflow/shared';
import { useAuthStore } from '@/stores/auth.store';

export const API_URL = import.meta.env.VITE_API_URL ?? '/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request: attach the in-memory access token ───────────────────────────────
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Response: transparently refresh an expired access token once ─────────────

/**
 * Single-flight refresh: if several requests fail with 401 at the same time,
 * they all wait for ONE refresh call. Firing several would trip the server's
 * refresh-token reuse detection and log the user out.
 */
let refreshPromise: Promise<string> | null = null;

export function refreshSession(): Promise<string> {
  refreshPromise ??= axios
    .post<ApiSuccess<AuthResponse>>(`${API_URL}/auth/refresh`, null, { withCredentials: true })
    .then(({ data }) => {
      useAuthStore.getState().setSession(data.data.user, data.data.accessToken);
      return data.data.accessToken;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

const AUTH_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const isAuthEndpoint = AUTH_ENDPOINTS.some((p) => original?.url?.includes(p));

    if (error.response?.status !== 401 || !original || original._retried || isAuthEndpoint) {
      throw error;
    }

    original._retried = true;
    try {
      const token = await refreshSession();
      original.headers.Authorization = `Bearer ${token}`;
      return api(original);
    } catch {
      useAuthStore.getState().clearSession();
      throw error;
    }
  },
);

/** Unwraps the `{ success, data }` envelope. */
export async function unwrap<T>(request: Promise<{ data: ApiSuccess<T> }>): Promise<T> {
  const { data } = await request;
  return data.data;
}
