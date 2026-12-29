import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([
  {
    test: {
      name: 'unit-node',
      environment: 'node',
      include: [
        'packages/config/**/*.test.ts',
        'packages/money/src/**/*.test.ts',
        'packages/platform/src/**/*.test.ts',
        'packages/sdk/src/**/*.test.ts',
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
        'packages/sdk/src/**/*.test.tsx',
        'packages/ui/src/**/*.test.tsx',
        'apps/web/src/**/*.test.tsx',
        'apps/admin-app/src/**/*.test.tsx',
      ],
    },
  },
]);
