import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([
  {
    test: {
      name: 'unit-node',
      environment: 'node',
      include: [
        'packages/utils/src/**/*.test.ts',
        'packages/api-client/src/**/*.test.ts',
        'packages/ui/src/**/*.test.ts',
        'apps/web/src/**/*.test.ts',
        'apps/admin-app/src/**/*.test.ts',
      ],
    },
  },
  {
    test: {
      name: 'ui-jsdom',
      environment: 'jsdom',
      globals: true,
      include: [
        'packages/ui/src/**/*.test.tsx',
        'apps/web/src/**/*.test.tsx',
        'apps/admin-app/src/**/*.test.tsx',
      ],
    },
  },
]);
