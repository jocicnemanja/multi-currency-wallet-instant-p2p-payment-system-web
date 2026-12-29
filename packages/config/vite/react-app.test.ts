import { describe, expect, it } from 'vitest';
import { createReactViteConfig, resolveVendorChunk } from './react-app.mjs';

function extractManualChunks(config: ReturnType<typeof createReactViteConfig>) {
  const output = config.build?.rollupOptions?.output;
  if (!output || Array.isArray(output) || typeof output.manualChunks !== 'function') {
    throw new Error('Expected rollupOptions.output.manualChunks function');
  }
  return output.manualChunks;
}

describe('resolveVendorChunk', () => {
  it('maps core React and router packages on both POSIX and Windows paths', () => {
    expect(resolveVendorChunk('/repo/node_modules/react/index.js')).toBe('vendor-react');
    expect(resolveVendorChunk('C:\\repo\\node_modules\\react-dom\\client.js')).toBe('vendor-react');
    expect(resolveVendorChunk('/repo/node_modules/react-router/dist/index.mjs')).toBe(
      'vendor-react',
    );
    expect(resolveVendorChunk('C:\\repo\\node_modules\\scheduler\\index.js')).toBe('vendor-react');
  });

  it('maps TanStack Query to vendor-query without capturing devtools', () => {
    expect(resolveVendorChunk('/repo/node_modules/@tanstack/react-query/build/modern/index.js')).toBe(
      'vendor-query',
    );
    expect(
      resolveVendorChunk('/repo/node_modules/@tanstack/react-query-devtools/build/modern/index.js'),
    ).toBeUndefined();
  });

  it('maps React Aria ecosystem packages to vendor-aria', () => {
    expect(resolveVendorChunk('/repo/node_modules/react-aria-components/dist/index.mjs')).toBe(
      'vendor-aria',
    );
    expect(resolveVendorChunk('C:\\repo\\node_modules\\@react-aria\\button\\dist\\main.js')).toBe(
      'vendor-aria',
    );
    expect(resolveVendorChunk('/repo/node_modules/@react-stately/table/dist/module.js')).toBe(
      'vendor-aria',
    );
    expect(resolveVendorChunk('/repo/node_modules/@internationalized/date/dist/main.js')).toBe(
      'vendor-aria',
    );
  });

  it('returns undefined for feature routes and other libraries so Rollup splits them naturally', () => {
    expect(resolveVendorChunk('/repo/apps/admin-app/src/routes/transactions-route.tsx')).toBeUndefined();
    expect(resolveVendorChunk('/repo/node_modules/zod/lib/index.mjs')).toBeUndefined();
  });
});

describe('createReactViteConfig', () => {
  it('configures server and preview port plus shared manualChunks', () => {
    const config = createReactViteConfig({ port: 5174 });
    const manualChunks = extractManualChunks(config);

    expect(config.server?.port).toBe(5174);
    expect(config.preview?.port).toBe(5174);
    expect(
      manualChunks('/repo/node_modules/react/index.js', {
        getModuleIds: () => [][Symbol.iterator](),
        getModuleInfo: () => null,
      }),
    ).toBe('vendor-react');
  });

  it('evaluates optional app-specific manualChunks before shared vendor rules and merges overrides', () => {
    const config = createReactViteConfig({
      port: 5175,
      manualChunks(id) {
        if (id.includes('node_modules/pdfjs-dist/')) {
          return 'vendor-pdf';
        }
        return undefined;
      },
      overrides: {
        server: { strictPort: true },
      },
    });
    const manualChunks = extractManualChunks(config);
    const meta = {
      getModuleIds: () => [][Symbol.iterator](),
      getModuleInfo: () => null,
    };

    expect(config.server?.port).toBe(5175);
    expect(config.server?.strictPort).toBe(true);
    expect(manualChunks('/repo/node_modules/pdfjs-dist/build/pdf.mjs', meta)).toBe('vendor-pdf');
    expect(manualChunks('/repo/node_modules/@tanstack/react-query/index.js', meta)).toBe(
      'vendor-query',
    );
  });
});
