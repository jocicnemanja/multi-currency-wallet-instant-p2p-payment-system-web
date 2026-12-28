import { describe, expect, it } from 'vitest';
import { buildPageResponse, formatSortParam, mapPageResponse, parseSortParam } from './pagination';

describe('pagination helpers', () => {
  it('slices items into a 0-based PageResponse and maps content', () => {
    const page = buildPageResponse({
      items: [10, 20, 30, 40, 50],
      page: 1,
      size: 2,
      sorted: true,
    });

    expect(page.content).toEqual([30, 40]);
    expect(page.number).toBe(1);
    expect(page.totalPages).toBe(3);
    expect(page.totalElements).toBe(5);
    expect(page.first).toBe(false);
    expect(page.last).toBe(false);

    const mapped = mapPageResponse(page, (value) => `#${value}`);
    expect(mapped.content).toEqual(['#30', '#40']);
    expect(mapped.totalElements).toBe(5);
  });

  it('formats and parses Spring sort strings consistently', () => {
    const formatted = formatSortParam({ field: 'referenceCode', direction: 'desc' });
    expect(formatted).toBe('referenceCode,desc');
    expect(parseSortParam(formatted ?? null)).toEqual({
      field: 'referenceCode',
      direction: 'desc',
    });
  });
});
