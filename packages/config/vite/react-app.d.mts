import type { UserConfig } from 'vite';

export type VendorChunkName = 'vendor-react' | 'vendor-query' | 'vendor-aria';

export interface ReactViteConfigOptions {
  /** Dev and preview server port for the application. */
  port: number;
  /**
   * Optional application-specific chunk resolver evaluated before the shared vendor rules.
   * Return `undefined` to fall back to `resolveVendorChunk(id)` and Rollup's automatic code splitting.
   */
  manualChunks?: (id: string) => string | undefined;
  /** Optional Vite config overrides deeply merged on top of the shared preset via `mergeConfig`. */
  overrides?: UserConfig;
}

export function resolveVendorChunk(id: string): VendorChunkName | undefined;

export function createReactViteConfig(options: ReactViteConfigOptions): UserConfig;
