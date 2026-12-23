import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export const baseConfig = tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
);

export const reactAriaRestriction = {
  ignores: ['packages/ui/src/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: 'react-aria-components',
            message:
              'Import UI primitives from @repo/ui instead of react-aria-components directly.',
          },
        ],
        patterns: [
          {
            group: ['@repo/*/src/**'],
            message:
              'Deep imports into package internals are forbidden. Use the barrel export.',
          },
        ],
      },
    ],
  },
};
