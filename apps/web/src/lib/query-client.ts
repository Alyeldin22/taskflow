import { MutationCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage, getErrorStatus } from './api/errors';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** Set to false to handle errors locally instead of showing a toast. */
      toastOnError?: boolean;
      successMessage?: string;
    };
  }
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      retry: (failureCount, error) => {
        const status = getErrorStatus(error);
        // Never retry client errors (401/403/404/422...)
        if (status && status >= 400 && status < 500) return false;
        return failureCount < 2;
      },
    },
  },
  // Centralized mutation feedback, so components don't repeat toast logic.
  mutationCache: new MutationCache({
    onError: (error, _vars, _ctx, mutation) => {
      if (mutation.meta?.toastOnError === false) return;
      toast.error(getErrorMessage(error));
    },
    onSuccess: (_data, _vars, _ctx, mutation) => {
      if (mutation.meta?.successMessage) toast.success(mutation.meta.successMessage);
    },
  }),
});
