import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([
  {
    test: {
      name: 'unit-node',
      environment: 'node',
      include: [
        'packages/utils/src/**/*.test.ts',
        'packages/api-client/src/**/*.test.ts',
        'packages/features/*/src/**/schemas/**/*.test.ts',
        'packages/features/*/src/**/mappers/**/*.test.ts',
        'packages/features/*/src/**/services/**/*.test.ts',
        'packages/features/*/src/**/utils/**/*.test.ts',
        'apps/admin-app/src/**/domain/**/*.test.ts',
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
        'packages/features/*/src/**/*.test.tsx',
        'apps/web/src/**/*.test.tsx',
        'apps/admin-app/src/**/*.test.tsx',
      ],
    },
  },
]);
