import {
  apiLayerConfig,
  baseConfig,
  capabilitySliceConfigs,
  pureComponentsConfig,
  pureModelConfig,
  reactAriaRestriction,
} from '@repo/config/eslint/base';
import {
  appConfigFilesBoundaries,
  boundariesConfig,
} from '@repo/config/eslint/boundaries';
import { reactConfig } from '@repo/config/eslint/react';

export default [
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/.turbo/**',
      '**/coverage/**',
      '**/storybook-static/**',
      '**/public/mockServiceWorker.js',
      '**/.github/modernize/**',
      '**/*.cjs',
    ],
  },
  ...baseConfig,
  boundariesConfig,
  appConfigFilesBoundaries,
  reactAriaRestriction,
  pureComponentsConfig,
  pureModelConfig,
  apiLayerConfig,
  ...capabilitySliceConfigs,
  reactConfig,
];
