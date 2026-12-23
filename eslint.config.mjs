import { baseConfig, reactAriaRestriction } from './packages/config/eslint/base.mjs';
import { boundariesConfig } from './packages/config/eslint/boundaries.mjs';
import { reactConfig } from './packages/config/eslint/react.mjs';

export default [
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/.turbo/**',
      '**/coverage/**',
      '**/public/mockServiceWorker.js',
    ],
  },
  ...baseConfig,
  boundariesConfig,
  reactAriaRestriction,
  reactConfig,
];
