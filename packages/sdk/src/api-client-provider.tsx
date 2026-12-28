import { createContext, use, type ReactElement, type ReactNode } from 'react';
import type { HttpClient } from './core/http-client';

const ApiClientContext = createContext<HttpClient | null>(null);

export interface ApiClientProviderProps {
  readonly client: HttpClient;
  readonly children: ReactNode;
}

export function ApiClientProvider({ client, children }: ApiClientProviderProps): ReactElement {
  return <ApiClientContext value={client}>{children}</ApiClientContext>;
}

export function useApiClient(): HttpClient {
  const client = use(ApiClientContext);
  if (!client) {
    throw new Error('useApiClient must be used inside an <ApiClientProvider>.');
  }
  return client;
}
