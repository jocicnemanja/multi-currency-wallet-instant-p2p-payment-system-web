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

const API_LAYER_MESSAGE =
  'The api/ layer depends only on model/ and @repo/* packages, never on capability slices or the feature view.';

const FEATURE_ROOT_MESSAGE =
  'Dependencies inside a feature point downward. Do not import the feature view or index.ts from its layers.';

const CAPABILITY_SLICES = ['list', 'detail', 'editor'];

// Matches the feature's own root files: '..', '../index' and '../<features>-view'.
const FEATURE_ROOT_PATTERN = {
  regex: String.raw`^(?:\.\./)*\.\.(?:/|/index(?:\.\w+)?|/[^/]+-view(?:\.\w+)*)?$`,
  message: FEATURE_ROOT_MESSAGE,
};

// no-restricted-imports only sees static imports, so import() needs its own rule.
// The slash is written as \u002F because esquery does not accept one inside a regex.
function restrictDynamicImports(folders, message, extraSources = []) {
  const sources = [
    String.raw`(?:^|\u002F)(?:${folders.join('|')})\u002F`,
    String.raw`^(?:\.\.\u002F)*\.\.(?:\u002F|\u002Findex(?:\.\w+)?|\u002F[^\u002F]+-view(?:\.\w+)*)?$`,
    ...extraSources,
  ];
  return {
    'no-restricted-syntax': [
      'error',
      { selector: `ImportExpression[source.value=/${sources.join('|')}/]`, message },
    ],
  };
}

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
          FEATURE_ROOT_PATTERN,
        ],
      },
    ],
    ...restrictDynamicImports(['api', 'testing', ...CAPABILITY_SLICES], PURE_MODEL_MESSAGE, [
      '^(?:react|react-dom|@repo\\u002F(?:ui|sdk)|@tanstack\\u002Freact-query)$',
    ]),
  },
};

export const apiLayerConfig = {
  files: ['apps/*/src/features/*/api/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [REACT_ARIA_PATH],
        patterns: [
          PACKAGE_INTERNALS_PATTERN,
          {
            group: CAPABILITY_SLICES.map((slice) => `**/${slice}/**`),
            message: API_LAYER_MESSAGE,
          },
          FEATURE_ROOT_PATTERN,
        ],
      },
    ],
    ...restrictDynamicImports(CAPABILITY_SLICES, API_LAYER_MESSAGE),
  },
};

export const capabilitySliceConfigs = CAPABILITY_SLICES.flatMap((slice) => {
  const siblings = {
    group: siblingPatterns(slice),
    message: SLICE_ISOLATION_MESSAGE,
  };
  const otherSlices = CAPABILITY_SLICES.filter((other) => other !== slice);
  return [
    {
      files: [`apps/*/src/features/*/${slice}/**/*.tsx`],
      rules: {
        ...createPureComponentRules([siblings, FEATURE_ROOT_PATTERN]),
        ...restrictDynamicImports(['api', ...otherSlices], PURE_COMPONENT_MESSAGE, [
          '^(?:@repo\\u002Fsdk|@tanstack\\u002Freact-query)$',
          String.raw`(?:^|\u002F)model\u002F[^\u002F]*-policy`,
        ]),
      },
    },
    {
      files: [`apps/*/src/features/*/${slice}/**/*.ts`],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            paths: [REACT_ARIA_PATH],
            patterns: [PACKAGE_INTERNALS_PATTERN, siblings, FEATURE_ROOT_PATTERN],
          },
        ],
        ...restrictDynamicImports(otherSlices, SLICE_ISOLATION_MESSAGE),
      },
    },
  ];
});
