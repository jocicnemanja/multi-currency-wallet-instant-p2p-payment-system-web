import { QueryClientProvider } from '@tanstack/react-query';
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { ApiClientProvider, HttpClient } from '@repo/api-client';
import { ToastProvider } from '@repo/ui';
import { createConsoleLogger } from '@repo/utils';
import type { AppEnv } from '../config/env';
import { createQueryClient } from './query-client';

export interface AppProvidersProps {
  readonly env: AppEnv;
  readonly children: ReactNode;
}

export function AppProviders({ env, children }: AppProvidersProps): ReactElement {
  const [queryClient] = useState(() => createQueryClient());
  const apiClient = useMemo(
    () =>
      new HttpClient({
        baseUrl: env.apiBaseUrl,
        logger: createConsoleLogger(import.meta.env.DEV ? 'debug' : 'warn'),
      }),
    [env.apiBaseUrl],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={apiClient}>
        <ToastProvider>{children}</ToastProvider>
      </ApiClientProvider>
    </QueryClientProvider>
  );
}
