import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export const baseConfig = tseslint.config(js.configs.recommended, ...tseslint.configs.recommended, {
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
});

const REACT_ARIA_PATH = {
  name: 'react-aria-components',
  message: 'Import UI primitives from @repo/ui instead of react-aria-components directly.',
};

const PACKAGE_INTERNALS_PATTERN = {
  group: ['@repo/*/src/**', '**/packages/*/src/**'],
  message: 'Deep imports into package internals are forbidden. Use the barrel export.',
};

export const reactAriaRestriction = {
  ignores: ['packages/ui/src/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      { paths: [REACT_ARIA_PATH], patterns: [PACKAGE_INTERNALS_PATTERN] },
    ],
  },
};

const PURE_COMPONENT_MESSAGE =
  'Feature components are presentational. Do this in a hook and pass the result as props.';

// Repeats the restrictions above because a later config replaces the rule's options.
export const pureComponentsConfig = {
  files: ['apps/*/src/features/*/components/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          REACT_ARIA_PATH,
          { name: '@tanstack/react-query', message: PURE_COMPONENT_MESSAGE },
          { name: '@repo/api-client', message: PURE_COMPONENT_MESSAGE },
        ],
        patterns: [
          PACKAGE_INTERNALS_PATTERN,
          {
            group: [
              '**/api/**',
              '**/mappers/**',
              '**/domain/**',
              '**/types/*.dto',
              '**/hooks/use-*-queries',
              '**/hooks/use-*-mutations',
            ],
            message: PURE_COMPONENT_MESSAGE,
          },
        ],
      },
    ],
    'no-restricted-globals': ['error', { name: 'confirm', message: 'Use ConfirmDialog.' }],
    'no-restricted-properties': [
      'error',
      { object: 'window', property: 'confirm', message: 'Use ConfirmDialog.' },
    ],
  },
};
