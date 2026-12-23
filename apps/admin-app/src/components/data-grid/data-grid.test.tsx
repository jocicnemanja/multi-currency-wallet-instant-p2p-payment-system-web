import '@testing-library/jest-dom/vitest';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import type { SpringPage } from '../../types/spring-page';
import { DataGrid, type DataGridColumn } from './data-grid';

beforeAll(() => {
  if (typeof globalThis.CSS === 'undefined' || typeof globalThis.CSS.escape !== 'function') {
    Object.defineProperty(globalThis, 'CSS', {
      value: { escape: (value: string) => value.replace(/([^\w-])/g, '\\$1') },
      writable: true,
    });
  }
});

interface SampleItem {
  id: string;
  name: string;
}

const columns: readonly DataGridColumn<SampleItem>[] = [
  {
    id: 'name',
    header: 'Name',
    isRowHeader: true,
    allowsSorting: true,
    cell: (item) => <strong>{item.name}</strong>,
  },
  { id: 'code', header: 'Code', cell: (item) => `#${item.id}` },
];

const getRowId = (item: SampleItem) => item.id;

function makeSpringPage(overrides: Partial<SpringPage<SampleItem>> = {}): SpringPage<SampleItem> {
  const content = overrides.content ?? [
    { id: '1', name: 'Alpha' },
    { id: '2', name: 'Beta' },
  ];
  const number = overrides.number ?? 1;
  const size = overrides.size ?? 10;
  const totalElements = overrides.totalElements ?? 23;
  const totalPages = overrides.totalPages ?? 3;

  return {
    content,
    pageable: {
      pageNumber: number,
      pageSize: size,
      offset: number * size,
      paged: true,
      unpaged: false,
      sort: { empty: true, sorted: false, unsorted: true },
    },
    totalElements,
    totalPages,
    first: overrides.first ?? number === 0,
    last: overrides.last ?? number >= totalPages - 1,
    size,
    number,
    numberOfElements: content.length,
    empty: content.length === 0,
    sort: { empty: true, sorted: false, unsorted: true },
    ...overrides,
  };
}

describe('DataGrid', () => {
  it('adapts SpringPage pagination (0-based <-> 1-based), page size, and sort changes', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    const onSortChange = vi.fn();
    const pageData = makeSpringPage({ number: 1, size: 10, totalElements: 23, totalPages: 3 });

    render(
      <DataGrid
        aria-label="Sample items"
        pageData={pageData}
        columns={columns}
        getRowId={getRowId}
        pageSize={10}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        sort={{ field: 'name', direction: 'asc' }}
        onSortChange={onSortChange}
      />,
    );

    expect(screen.getByRole('rowheader', { name: 'Alpha' })).toBeInTheDocument();
    expect(screen.getByText('Alpha').tagName).toBe('STRONG');
    expect(screen.getByRole('gridcell', { name: '#2' })).toBeInTheDocument();
    expect(screen.getByText('Showing 11–20 of 23')).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Previous' }));
    expect(onPageChange).toHaveBeenCalledWith(0);

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    await user.selectOptions(screen.getByLabelText('Rows per page'), '20');
    expect(onPageSizeChange).toHaveBeenCalledWith(20);

    await user.click(screen.getByRole('columnheader', { name: /Name/ }));
    expect(onSortChange).toHaveBeenCalledWith('name');
  });

  it('hides table and pagination for loading, error, and empty states', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    const { rerender } = render(
      <DataGrid
        aria-label="Sample items"
        pageData={undefined}
        columns={columns}
        getRowId={getRowId}
        pageSize={10}
        onPageChange={vi.fn()}
        isLoading
        loading={{ label: 'Loading sample items' }}
        error={{ title: 'Load failed', onRetry }}
        empty={{ title: 'Nothing found' }}
      />,
    );

    expect(screen.getByRole('status', { name: 'Loading sample items' })).toBeInTheDocument();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Table pagination' })).not.toBeInTheDocument();

    rerender(
      <DataGrid
        aria-label="Sample items"
        pageData={undefined}
        columns={columns}
        getRowId={getRowId}
        pageSize={10}
        onPageChange={vi.fn()}
        isError
        error={{ title: 'Load failed', onRetry }}
        empty={{ title: 'Nothing found' }}
      />,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('navigation', { name: 'Table pagination' })).not.toBeInTheDocument();

    rerender(
      <DataGrid
        aria-label="Sample items"
        pageData={makeSpringPage({ content: [], number: 0, totalElements: 0, totalPages: 0 })}
        columns={columns}
        getRowId={getRowId}
        pageSize={10}
        onPageChange={vi.fn()}
        empty={{ title: 'Nothing found' }}
      />,
    );

    expect(screen.getByText('Nothing found')).toBeInTheDocument();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Table pagination' })).not.toBeInTheDocument();
  });

  it('offers a way back when the requested page is past the last one', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <DataGrid
        aria-label="Sample items"
        pageData={makeSpringPage({ content: [], number: 7, totalElements: 23, totalPages: 3 })}
        columns={columns}
        getRowId={getRowId}
        pageSize={10}
        onPageChange={onPageChange}
        empty={{ title: 'Nothing found' }}
      />,
    );

    expect(screen.queryByText('Nothing found')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Go to last page' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('keeps loaded rows visible when a refetch fails', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <DataGrid
        aria-label="Sample items"
        pageData={makeSpringPage()}
        columns={columns}
        getRowId={getRowId}
        pageSize={10}
        onPageChange={vi.fn()}
        isError
        error={{ title: 'Load failed', onRetry }}
      />,
    );

    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not refresh');
    expect(screen.queryByText('Load failed')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
