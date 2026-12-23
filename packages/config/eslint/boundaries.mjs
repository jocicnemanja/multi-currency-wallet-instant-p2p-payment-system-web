import boundaries from 'eslint-plugin-boundaries';

export const boundariesConfig = {
  plugins: { boundaries },
  settings: {
    'boundaries/include': ['apps/**/*', 'packages/**/*'],
    'boundaries/elements': [
      { type: 'app', pattern: 'apps/*', capture: ['appName'] },
      { type: 'feature', pattern: 'packages/features/*', capture: ['featureName'] },
      { type: 'ui', pattern: 'packages/ui' },
      { type: 'api-client', pattern: 'packages/api-client' },
      { type: 'utils', pattern: 'packages/utils' },
      { type: 'config', pattern: 'packages/config' },
    ],
  },
  rules: {
    'boundaries/element-types': [
      'error',
      {
        default: 'disallow',
        rules: [
          { from: 'app', allow: ['feature', 'ui', 'api-client', 'utils'] },
          { from: 'feature', allow: ['ui', 'api-client', 'utils'] },
          { from: 'ui', allow: ['utils'] },
          { from: 'api-client', allow: ['utils'] },
          { from: 'utils', allow: [] },
        ],
      },
    ],
  },
};
