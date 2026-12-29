import react from '@vitejs/plugin-react';
import { defineConfig, mergeConfig } from 'vite';

const REACT_VENDOR_PATTERN =
  /node_modules[\\/](?:react|react-dom|react-router|scheduler)[\\/]/;
const QUERY_VENDOR_PATTERN = /node_modules[\\/]@tanstack[\\/]react-query[\\/]/;
const ARIA_VENDOR_PATTERN =
  /node_modules[\\/](?:react-aria-components|@react-aria|@react-stately|@react-types|@internationalized)[\\/]/;

export function resolveVendorChunk(id) {
  if (REACT_VENDOR_PATTERN.test(id)) {
    return 'vendor-react';
  }
  if (QUERY_VENDOR_PATTERN.test(id)) {
    return 'vendor-query';
  }
  if (ARIA_VENDOR_PATTERN.test(id)) {
    return 'vendor-aria';
  }
  return undefined;
}

export function createReactViteConfig({ port, manualChunks, overrides } = {}) {
  const baseConfig = {
    plugins: [react()],
    ...(typeof port === 'number'
      ? {
          server: { port },
          preview: { port },
        }
      : {}),
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (typeof manualChunks === 'function') {
              const appChunk = manualChunks(id);
              if (appChunk !== undefined) {
                return appChunk;
              }
            }
            return resolveVendorChunk(id);
          },
        },
      },
    },
  };

  return defineConfig(overrides ? mergeConfig(baseConfig, overrides) : baseConfig);
}
