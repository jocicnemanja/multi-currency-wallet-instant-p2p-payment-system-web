import { createContext, use, type ReactElement, type ReactNode } from 'react';
import type { HttpClient } from '../core/http-client';

export interface SdkProviderProps<TSdk> {
  readonly sdk: TSdk;
  readonly children: ReactNode;
}

export interface SdkContextPair<TSdk> {
  readonly Provider: (props: SdkProviderProps<TSdk>) => ReactElement;
  readonly useSdk: () => TSdk;
}

export function createSdkContext<TSdk>(displayName: string): SdkContextPair<TSdk> {
  const Context = createContext<TSdk | null>(null);

  function Provider({ sdk, children }: SdkProviderProps<TSdk>): ReactElement {
    return <Context value={sdk}>{children}</Context>;
  }

  function useSdkInstance(): TSdk {
    const sdk = use(Context);
    if (!sdk) {
      throw new Error(`use${displayName} must be used inside <${displayName}Provider>.`);
    }
    return sdk;
  }

  return { Provider, useSdk: useSdkInstance };
}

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
