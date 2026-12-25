import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { createContext, use, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { ApiClientProvider, HttpClient } from '@repo/api-client';
import { ToastProvider } from '@repo/ui';
import { createConsoleLogger } from '@repo/utils';
import type { AppEnv } from '../config/env';
import { createQueryClient } from './query-client';

const AppEnvContext = createContext<AppEnv | null>(null);

export function useAppEnv(): AppEnv {
  const env = use(AppEnvContext);
  if (!env) {
    throw new Error('useAppEnv must be used inside <AppProviders>.');
  }
  return env;
}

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
    <AppEnvContext value={env}>
      <QueryClientProvider client={queryClient}>
        <ApiClientProvider client={apiClient}>
          <ToastProvider>{children}</ToastProvider>
        </ApiClientProvider>
        {import.meta.env.DEV ? <ReactQueryDevtools initialIsOpen={false} /> : null}
      </QueryClientProvider>
    </AppEnvContext>
  );
}
