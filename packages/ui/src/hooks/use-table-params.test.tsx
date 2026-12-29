import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import { useTableParams } from './use-table-params';

function createWrapper(initialEntry = '/transactions') {
  return function Wrapper({ children }: { readonly children: ReactNode }) {
    return <MemoryRouter initialEntries={[initialEntry]}>{children}</MemoryRouter>;
  };
}

describe('useTableParams', () => {
  it('hydrates search, filters, page, size, and sort from URL and resets cleanly', () => {
    const { result } = renderHook(
      () =>
        useTableParams({
          defaultPage: 0,
          defaultSize: 10,
          defaultSort: { field: 'occurredAt', direction: 'desc' },
          defaultFilters: { status: '', currency: '' },
        }),
      {
        wrapper: createWrapper('/transactions?status=POSTED&currency=EUR&size=20&page=1'),
      },
    );

    expect(result.current.params.page).toBe(1);
    expect(result.current.params.size).toBe(20);
    expect(result.current.params.filters).toEqual({ status: 'POSTED', currency: 'EUR' });
    expect(result.current.hasActiveFilters).toBe(true);

    act(() => {
      result.current.setFilter('currency', 'USD');
    });

    expect(result.current.params.page).toBe(0);
    expect(result.current.params.filters.currency).toBe('USD');

    act(() => {
      result.current.resetAll();
    });

    expect(result.current.hasActiveFilters).toBe(false);
    expect(result.current.params.filters).toEqual({ status: '', currency: '' });
  });

  it('sanitizes invalid URL filters/sort and preserves unmanaged query parameters on update and reset', () => {
    const { result } = renderHook(
      () => ({
        table: useTableParams({
          defaultPage: 0,
          defaultSize: 10,
          defaultSort: { field: 'occurredAt', direction: 'desc' },
          allowedSortFields: ['occurredAt', 'amountMinor'],
          defaultFilters: { status: '', currency: '' },
          allowedFilterValues: {
            status: ['PENDING', 'POSTED'],
            currency: ['USD', 'EUR'],
          },
        }),
        location: useLocation(),
      }),
      {
        wrapper: createWrapper(
          '/transactions?tab=audit&status=INVALID&sort=hacked,asc&currency=EUR',
        ),
      },
    );

    expect(result.current.table.params.filters).toEqual({ status: '', currency: 'EUR' });
    expect(result.current.table.params.sort).toEqual({ field: 'occurredAt', direction: 'desc' });
    expect(result.current.table.hasActiveFilters).toBe(true);

    act(() => {
      result.current.table.setFilter('status', 'POSTED');
    });

    expect(result.current.location.search).toContain('tab=audit');
    expect(result.current.location.search).toContain('status=POSTED');

    act(() => {
      result.current.table.resetAll();
    });

    expect(result.current.location.search).toBe('?tab=audit');
    expect(result.current.table.hasActiveFilters).toBe(false);
  });
});
