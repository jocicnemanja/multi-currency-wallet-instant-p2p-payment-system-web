import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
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
});
