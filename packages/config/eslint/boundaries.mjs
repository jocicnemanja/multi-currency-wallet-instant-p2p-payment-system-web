import { relative, resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import boundaries from 'eslint-plugin-boundaries';

// Rebuilt from the cwd so the drive letter has the same case as the file paths ESLint reports.
// On Windows a `c:` / `C:` mismatch makes boundaries treat every file as outside the root and skip it.
const ROOT_PATH = resolve(
  relative(process.cwd(), fileURLToPath(new URL('../../..', import.meta.url))),
);
const RESOLVER_PATH = fileURLToPath(new URL('./workspace-resolver.cjs', import.meta.url));

const PACKAGES = ['ui', 'api-client', 'utils', 'types', 'config'];
const APP_PACKAGES = ['ui', 'api-client', 'utils', 'types'];

export const boundariesConfig = {
  plugins: { boundaries },
  settings: {
    'import/resolver': { [RESOLVER_PATH]: {} },
    'boundaries/root-path': ROOT_PATH,
    'boundaries/dependency-nodes': ['import', 'dynamic-import', 'export'],
    'boundaries/include': ['apps/**/*', 'packages/**/*'],
    'boundaries/elements': [
      {
        type: 'feature',
        mode: 'folder',
        pattern: 'apps/*/src/features/*',
        capture: ['appName', 'featureName'],
      },
      { type: 'app', mode: 'folder', pattern: 'apps/*', capture: ['appName'] },
      ...PACKAGES.map((name) => ({
        type: name,
        mode: 'folder',
        pattern: `packages/${name}`,
      })),
    ],
  },
  rules: {
    'boundaries/element-types': [
      'error',
      {
        default: 'disallow',
        rules: [
          {
            from: 'app',
            allow: [['feature', { appName: '${from.appName}' }], ...APP_PACKAGES],
          },
          { from: 'feature', allow: APP_PACKAGES },
          { from: 'ui', allow: ['utils', 'types'] },
          { from: 'api-client', allow: ['utils', 'types'] },
          { from: 'utils', allow: ['types'] },
        ],
      },
    ],
    'boundaries/entry-point': [
      'error',
      {
        default: 'allow',
        rules: [
          {
            target: ['feature'],
            disallow: ['**'],
            message:
              'Import a feature through its index.ts. Only testing/ (or mocks/) is also open, for the MSW worker and route tests.',
          },
          { target: ['feature'], allow: ['index.ts', 'testing/*.ts', 'mocks/*.ts'] },
        ],
      },
    ],
  },
};
