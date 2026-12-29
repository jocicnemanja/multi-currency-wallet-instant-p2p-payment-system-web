import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const REACT_VENDOR_PATTERN =
  /node_modules[\\/](?:react|react-dom|react-router|scheduler)[\\/]/;
const QUERY_VENDOR_PATTERN = /node_modules[\\/]@tanstack[\\/]react-query[\\/]/;
const ARIA_VENDOR_PATTERN =
  /node_modules[\\/](?:react-aria-components|@react-aria|@react-stately|@react-types|@internationalized)[\\/]/;

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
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
        },
      },
    },
  },
});

