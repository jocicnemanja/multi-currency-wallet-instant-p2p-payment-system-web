import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadCsvFile } from './download';

function stubDomForDownload() {
  let capturedBlob: Blob | undefined;
  const anchor = {
    href: '',
    download: '',
    click: vi.fn(),
  };

  const createObjectURL = vi.fn((blob: Blob) => {
    capturedBlob = blob;
    return 'blob:http://localhost/csv';
  });
  const revokeObjectURL = vi.fn();
  const createElement = vi.fn(() => anchor);

  vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
  vi.stubGlobal('document', { createElement });

  return {
    anchor,
    createObjectURL,
    revokeObjectURL,
    createElement,
    getBlob: () => capturedBlob,
  };
}

describe('downloadCsvFile', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('prepends a UTF-8 BOM, triggers anchor download, and revokes the object URL', async () => {
    const { anchor, createElement, createObjectURL, revokeObjectURL, getBlob } =
      stubDomForDownload();

    downloadCsvFile('transactions-2026-12-29.csv', 'id,amount\n1,12.50');

    expect(createElement).toHaveBeenCalledWith('a');
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(anchor.href).toBe('blob:http://localhost/csv');
    expect(anchor.download).toBe('transactions-2026-12-29.csv');
    expect(anchor.click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:http://localhost/csv');

    const blob = getBlob();
    expect(blob).toBeInstanceOf(Blob);
    expect(blob?.type).toBe('text/csv;charset=utf-8;');
    const bytes = new Uint8Array(await blob!.arrayBuffer());
    // Note: Blob.text() strips a leading UTF-8 BOM per spec, so assert the raw bytes.
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)).toBe(
      '\uFEFFid,amount\n1,12.50',
    );
  });

  it('does not prepend a duplicate UTF-8 BOM if already present', async () => {
    const { getBlob } = stubDomForDownload();

    downloadCsvFile('already-bom.csv', '\uFEFFid,amount\n1,12.50');

    const blob = getBlob();
    expect(blob).toBeInstanceOf(Blob);
    const bytes = new Uint8Array(await blob!.arrayBuffer());
    expect(Array.from(bytes.slice(0, 6))).not.toEqual([0xef, 0xbb, 0xbf, 0xef, 0xbb, 0xbf]);
    expect(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)).toBe(
      '\uFEFFid,amount\n1,12.50',
    );
  });
});
