import { QueryClientProvider } from '@tanstack/react-query';
import {
  Suspense,
  createContext,
  lazy,
  use,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createConsoleLogger, type AppEnv } from '@repo/platform';
import { ApiClientProvider, HttpClient } from '@repo/sdk';
import { ToastProvider } from '@repo/ui';
import { createQueryClient } from './query-client';

const LazyReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((module) => ({
        default: module.ReactQueryDevtools,
      })),
    )
  : null;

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
        {LazyReactQueryDevtools ? (
          <Suspense fallback={null}>
            <LazyReactQueryDevtools initialIsOpen={false} />
          </Suspense>
        ) : null}
      </QueryClientProvider>
    </AppEnvContext>
  );
}
