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
  message: 'Deep imports into package internals are forbidden. Use declared package exports.',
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
  'Feature components are presentational. Do this in a hook/presenter and pass the result as props.';

const PURE_MODEL_MESSAGE =
  'The model/ layer must remain pure domain logic with no UI, HTTP, or capability-slice dependencies.';

const SLICE_ISOLATION_MESSAGE =
  'Capability slices (list, detail, editor) must remain independent. Compose them in <feature>-view.tsx.';

const CAPABILITY_SLICES = ['list', 'detail', 'editor'];

function siblingPatterns(slice) {
  return CAPABILITY_SLICES.filter((other) => other !== slice).flatMap((other) => [
    `../${other}/**`,
    `**/${other}/**`,
  ]);
}

function createPureComponentRules(extraForbiddenGroups = []) {
  return {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          REACT_ARIA_PATH,
          { name: '@tanstack/react-query', message: PURE_COMPONENT_MESSAGE },
          { name: '@repo/sdk', allowTypeImports: true, message: PURE_COMPONENT_MESSAGE },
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
              '**/model/*-policy*',
            ],
            message: PURE_COMPONENT_MESSAGE,
          },
          ...extraForbiddenGroups,
        ],
      },
    ],
    'no-restricted-globals': ['error', { name: 'confirm', message: 'Use ConfirmDialog.' }],
    'no-restricted-properties': [
      'error',
      { object: 'window', property: 'confirm', message: 'Use ConfirmDialog.' },
    ],
  };
}

export const pureComponentsConfig = {
  files: ['apps/*/src/features/*/components/**/*.{ts,tsx}'],
  rules: createPureComponentRules(),
};

export const pureModelConfig = {
  files: ['apps/*/src/features/*/model/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          REACT_ARIA_PATH,
          { name: 'react', message: PURE_MODEL_MESSAGE },
          { name: 'react-dom', message: PURE_MODEL_MESSAGE },
          { name: '@repo/ui', message: PURE_MODEL_MESSAGE },
          { name: '@repo/sdk', allowTypeImports: true, message: PURE_MODEL_MESSAGE },
          { name: '@tanstack/react-query', message: PURE_MODEL_MESSAGE },
        ],
        patterns: [
          PACKAGE_INTERNALS_PATTERN,
          {
            group: [
              '../api/**',
              '../list/**',
              '../detail/**',
              '../editor/**',
              '../testing/**',
              '**/api/**',
              '**/list/**',
              '**/detail/**',
              '**/editor/**',
              '**/testing/**',
            ],
            message: PURE_MODEL_MESSAGE,
          },
        ],
      },
    ],
  },
};

export const capabilitySliceConfigs = CAPABILITY_SLICES.flatMap((slice) => {
  const siblings = {
    group: siblingPatterns(slice),
    message: SLICE_ISOLATION_MESSAGE,
  };
  return [
    {
      files: [`apps/*/src/features/*/${slice}/**/*.tsx`],
      rules: createPureComponentRules([siblings]),
    },
    {
      files: [`apps/*/src/features/*/${slice}/**/*.ts`],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            paths: [REACT_ARIA_PATH],
            patterns: [PACKAGE_INTERNALS_PATTERN, siblings],
          },
        ],
      },
    },
  ];
});
