/**
 * Resolver for eslint-plugin-boundaries. The default node resolver cannot follow
 * extensionless TypeScript imports or `@repo/*` package subpath exports, and unresolved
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

function resolveWorkspacePackage(pkgName, subpath) {
  const pkgDir = path.join(PACKAGES_DIR, pkgName);
  const pkgJsonPath = path.join(pkgDir, 'package.json');
  if (fs.statSync(pkgJsonPath, { throwIfNoEntry: false })?.isFile()) {
    const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
    const exportKey = subpath ? `./${subpath}` : '.';
    const exportTarget = pkgJson.exports?.[exportKey];
    const targetPath =
      typeof exportTarget === 'string'
        ? exportTarget
        : (exportTarget?.default ?? exportTarget?.import);
    if (typeof targetPath === 'string') {
      return path.resolve(pkgDir, targetPath);
    }
  }
  return subpath ? path.join(pkgDir, 'src', subpath) : path.join(pkgDir, 'src/index.ts');
}

module.exports = {
  interfaceVersion: 2,
  resolve(source, importer) {
    const workspacePackage = /^@repo\/([^/]+)(?:\/(.+))?$/.exec(source);
    const basePath = workspacePackage
      ? resolveWorkspacePackage(workspacePackage[1], workspacePackage[2])
      : source.startsWith('.')
        ? path.resolve(path.dirname(importer), source)
        : undefined;
    const resolved = basePath && findFile(basePath);
    return resolved ? { found: true, path: resolved } : { found: false };
  },
};
