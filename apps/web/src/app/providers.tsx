import { Suspense, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Toaster } from 'sonner';
import { FullPageSpinner } from '@/components/ui/feedback';
import { queryClient } from '@/lib/query-client';
import { useBootstrapSession } from '@/features/auth/hooks';

function SessionBootstrap({ children }: { children: ReactNode }) {
  useBootstrapSession();
  return children;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionBootstrap>
        <Suspense fallback={<FullPageSpinner />}>{children}</Suspense>
      </SessionBootstrap>
      <Toaster position="bottom-right" richColors closeButton />
      {import.meta.env.DEV && <ReactQueryDevtools buttonPosition="bottom-left" />}
    </QueryClientProvider>
  );
}
