import { describe, expect, it } from 'vitest';
import { escapeCsvCell, serializeCsv } from './csv';

describe('csv helpers', () => {
  it('quotes cells containing commas, double quotes, or newlines per RFC 4180', () => {
    expect(escapeCsvCell('Acme, Inc.')).toBe('"Acme, Inc."');
    expect(escapeCsvCell('Say "hello"')).toBe('"Say ""hello"""');
    expect(escapeCsvCell('Line 1\nLine 2')).toBe('"Line 1\nLine 2"');
  });

  it('neutralizes spreadsheet formula injection triggers while preserving signed numbers', () => {
    expect(escapeCsvCell('=CMD|\' /C calc\'!A0')).toBe('\'=CMD|\' /C calc\'!A0');
    expect(escapeCsvCell(' =SUM(A1:A5)')).toBe('\' =SUM(A1:A5)');
    expect(escapeCsvCell('+HYPERLINK("http://evil.test")')).toBe(
      '"+HYPERLINK(""http://evil.test"")"'.replace('"+', '"\'+'),
    );
    expect(escapeCsvCell('@IMPORTXML(A1,A2)')).toBe('"\'@IMPORTXML(A1,A2)"');
    expect(escapeCsvCell('-cmd')).toBe('\'-cmd');
    expect(escapeCsvCell('\t=1+1')).toBe('\'\t=1+1');

    // Valid numeric amounts must remain unprefixed numbers for spreadsheet math
    expect(escapeCsvCell('1250.50')).toBe('1250.50');
    expect(escapeCsvCell('-42.75')).toBe('-42.75');
    expect(escapeCsvCell('+100')).toBe('+100');
  });

  it('serializes headers and rows deterministically', () => {
    const csv = serializeCsv(
      ['id', 'counterparty', 'amount'],
      [
        ['tx_1', 'Acme, Inc.', '120.00'],
        ['tx_2', '=evil()', '-50.25'],
      ],
    );

    expect(csv).toBe('id,counterparty,amount\ntx_1,"Acme, Inc.",120.00\ntx_2,\'=evil(),-50.25');
  });
});
