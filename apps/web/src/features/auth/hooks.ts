import { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import type { LoginInput, RegisterInput } from '@taskflow/shared';
import { refreshSession } from '@/lib/api/client';
import { useAuthStore } from '@/stores/auth.store';
import { authApi } from './api';

/**
 * Runs once on app start: tries to restore the session from the httpOnly
 * refresh cookie, so a page reload does not log the user out.
 */
export function useBootstrapSession() {
  useEffect(() => {
    if (useAuthStore.getState().status !== 'loading') return;
    refreshSession().catch(() => useAuthStore.getState().clearSession());
  }, []);
}

export function useLogin() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (input: LoginInput) => authApi.login(input),
    onSuccess: ({ user, accessToken }) => setSession(user, accessToken),
    meta: { toastOnError: false },
  });
}

export function useRegister() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (input: RegisterInput) => authApi.register(input),
    onSuccess: ({ user, accessToken }) => setSession(user, accessToken),
    meta: { toastOnError: false },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const clearSession = useAuthStore((s) => s.clearSession);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      clearSession();
      // Drop every cached query so the next user never sees stale data.
      queryClient.clear();
      void navigate('/login', { replace: true });
    },
    meta: { toastOnError: false },
  });
}
