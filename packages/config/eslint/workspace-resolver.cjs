/**
 * Resolver for eslint-plugin-boundaries. The default node resolver cannot follow
 * extensionless TypeScript imports or `@repo/*` package exports, and unresolved
 * imports are silently skipped by the boundaries rules.
 */
const fs = require('node:fs');
const path = require('node:path');

// Relative to the cwd for the same drive-letter reason as ROOT_PATH in boundaries.mjs.
const PACKAGES_DIR = path.resolve(path.relative(process.cwd(), path.resolve(__dirname, '../..')));
const SUFFIXES = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];

function findFile(basePath) {
  return SUFFIXES.map((suffix) => basePath + suffix).find((candidate) =>
    fs.statSync(candidate, { throwIfNoEntry: false })?.isFile(),
  );
}

module.exports = {
  interfaceVersion: 2,
  resolve(source, importer) {
    const workspacePackage = /^@repo\/([^/]+)$/.exec(source);
    const basePath = workspacePackage
      ? path.join(PACKAGES_DIR, workspacePackage[1], 'src/index.ts')
      : source.startsWith('.')
        ? path.resolve(path.dirname(importer), source)
        : undefined;
    const resolved = basePath && findFile(basePath);
    return resolved ? { found: true, path: resolved } : { found: false };
  },
};
