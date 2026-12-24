import boundaries from 'eslint-plugin-boundaries';

export const boundariesConfig = {
  plugins: { boundaries },
  settings: {
    'boundaries/include': ['apps/**/*', 'packages/**/*'],
    'boundaries/elements': [
      { type: 'app', pattern: 'apps/*', capture: ['appName'] },
      { type: 'ui', pattern: 'packages/ui' },
      { type: 'api-client', pattern: 'packages/api-client' },
      { type: 'models', pattern: 'packages/models' },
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
          { from: 'app', allow: ['ui', 'api-client', 'models', 'utils'] },
          { from: 'ui', allow: ['utils'] },
          { from: 'api-client', allow: ['utils'] },
          { from: 'models', allow: ['utils'] },
          { from: 'utils', allow: [] },
        ],
      },
    ],
  },
};
