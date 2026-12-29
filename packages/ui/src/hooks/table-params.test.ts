import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PAGE_SIZES,
  formatSortParam,
  getNextSortState,
  parseSortParam,
  parseTableSearchParams,
  serializeTableSearchParams,
} from './table-params';

const DEFAULTS = {
  page: 0,
  size: 10,
  allowedPageSizes: DEFAULT_PAGE_SIZES,
  sort: { field: 'occurredAt', direction: 'desc' } as const,
  filters: { status: '', currency: '' },
};

describe('table-params', () => {
  it('parses valid URLSearchParams into typed table params', () => {
    const raw = new URLSearchParams(
      'page=2&size=20&sort=amountMinor,asc&search=adyen&status=POSTED&currency=EUR',
    );
    const parsed = parseTableSearchParams(raw, DEFAULTS);

    expect(parsed).toEqual({
      page: 2,
      size: 20,
      sort: { field: 'amountMinor', direction: 'asc' },
      search: 'adyen',
      filters: { status: 'POSTED', currency: 'EUR' },
    });
  });

  it('falls back to defaults for negative, malformed, or unsupported page/size values', () => {
    const raw = new URLSearchParams('page=-3&size=999');
    const parsed = parseTableSearchParams(raw, DEFAULTS);

    expect(parsed.page).toBe(0);
    expect(parsed.size).toBe(10);
    expect(parsed.sort).toEqual({ field: 'occurredAt', direction: 'desc' });

    const trailingGarbage = new URLSearchParams('page=2abc&size=10px');
    const parsedGarbage = parseTableSearchParams(trailingGarbage, DEFAULTS);
    expect(parsedGarbage.page).toBe(0);
    expect(parsedGarbage.size).toBe(10);
  });

  it('omits default values when serializing clean bookmarkable URLs', () => {
    const serialized = serializeTableSearchParams(
      {
        page: 0,
        size: 10,
        sort: { field: 'occurredAt', direction: 'desc' },
        search: '',
        filters: { status: '', currency: '' },
      },
      DEFAULTS,
    );

    expect(serialized.toString()).toBe('');
  });

  it('cycles sort state asc -> desc -> null', () => {
    const first = getNextSortState(null, 'amountMinor');
    expect(first).toEqual({ field: 'amountMinor', direction: 'asc' });

    const second = getNextSortState(first, 'amountMinor');
    expect(second).toEqual({ field: 'amountMinor', direction: 'desc' });

    const third = getNextSortState(second, 'amountMinor');
    expect(third).toBeNull();
  });

  it('formats and parses Spring sort strings consistently', () => {
    const formatted = formatSortParam({ field: 'referenceCode', direction: 'desc' });
    expect(formatted).toBe('referenceCode,desc');
    expect(parseSortParam(formatted ?? null)).toEqual({
      field: 'referenceCode',
      direction: 'desc',
    });
  });

  it('falls back to defaults when URL contains disallowed filter values or sort fields', () => {
    const raw = new URLSearchParams('sort=hackedField,asc&status=BOGUS&currency=EUR');
    const parsed = parseTableSearchParams(raw, {
      ...DEFAULTS,
      allowedSortFields: ['occurredAt', 'amountMinor'],
      allowedFilterValues: {
        status: ['PENDING', 'POSTED'],
        currency: ['USD', 'EUR'],
      },
    });

    expect(parsed.sort).toEqual({ field: 'occurredAt', direction: 'desc' });
    expect(parsed.filters).toEqual({ status: '', currency: 'EUR' });

    const explicitlyUnsorted = parseTableSearchParams(new URLSearchParams('sort='), {
      ...DEFAULTS,
      allowedSortFields: ['occurredAt', 'amountMinor'],
    });
    expect(explicitlyUnsorted.sort).toBeNull();
  });

  it('preserves unmanaged query params when serializing with baseSearchParams', () => {
    const base = new URLSearchParams('tab=audit&status=PENDING&page=2');
    const serialized = serializeTableSearchParams(
      {
        page: 0,
        size: 10,
        sort: { field: 'occurredAt', direction: 'desc' },
        search: '',
        filters: { status: 'POSTED', currency: '' },
      },
      DEFAULTS,
      base,
    );

    expect(serialized.get('tab')).toBe('audit');
    expect(serialized.get('status')).toBe('POSTED');
    expect(serialized.has('page')).toBe(false);
  });
});
