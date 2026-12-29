import '@testing-library/jest-dom/vitest';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Button } from '../button/button';
import { DataGrid } from './data-grid';
import type { DataGridColumn, DataGridPage } from './types';

beforeAll(() => {
  if (typeof globalThis.CSS === 'undefined' || typeof globalThis.CSS.escape !== 'function') {
    Object.defineProperty(globalThis, 'CSS', {
      value: { escape: (value: string) => value.replace(/([^\w-])/g, '\\$1') },
      writable: true,
    });
  }
});

interface SampleItem {
  readonly id: string;
  readonly name: string;
  readonly disabled?: boolean;
}

type SampleSortKey = 'name' | 'code';

const columns: readonly DataGridColumn<SampleItem, SampleSortKey>[] = [
  {
    id: 'name',
    header: 'Name',
    isRowHeader: true,
    sortable: true,
    cell: (item) => <strong>{item.name}</strong>,
  },
  {
    id: 'codeColumn',
    sortKey: 'code',
    header: <span>Code</span>,
    sortable: true,
    cell: (item) => `#${item.id}`,
  },
  {
    id: 'static',
    header: 'Static',
    cell: () => '—',
  },
];

const getRowId = (item: SampleItem) => item.id;

function makePage(overrides: Partial<DataGridPage<SampleItem>> = {}): DataGridPage<SampleItem> {
  return {
    content: [
      { id: '1', name: 'Alpha' },
      { id: '2', name: 'Beta' },
    ],
    number: 1,
    size: 10,
    totalElements: 23,
    totalPages: 3,
    ...overrides,
  };
}

describe('DataGrid', () => {
  it('renders 0-based pagination as 1-based UI, page size changes, and sort requests', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    const onSort = vi.fn();

    const { container } = render(
      <DataGrid<SampleItem, SampleSortKey>
        aria-label="Sample items"
        data={makePage()}
        columns={columns}
        getRowId={getRowId}
        pagination={{ onPageChange, onPageSizeChange }}
        sorting={{ value: { field: 'name', direction: 'asc' }, onSort }}
        toolbar={<div>Toolbar slot</div>}
        footer={<div>Footer slot</div>}
      />,
    );

    expect(screen.getByText('Toolbar slot')).toBeInTheDocument();
    expect(screen.getByText('Footer slot')).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: 'Alpha' })).toBeInTheDocument();
    expect(screen.getByText('Showing 11–20 of 23')).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Previous' }));
    expect(onPageChange).toHaveBeenCalledWith(0);

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    await user.click(screen.getByRole('button', { name: /Rows per page/ }));
    await user.click(screen.getByRole('option', { name: '20' }));
    expect(onPageSizeChange).toHaveBeenCalledWith(20);

    const nameHeader = screen.getByRole('columnheader', { name: /Name/ });
    expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');

    await user.click(nameHeader);
    expect(onSort).toHaveBeenLastCalledWith('name');

    // Columns with a sortKey report the key instead of the column id.
    await user.click(screen.getByRole('columnheader', { name: /Code/ }));
    expect(onSort).toHaveBeenLastCalledWith('code');

    const a11y = await axe(container);
    expect(a11y.violations).toEqual([]);
  });

  it('supports multiple selection, select-all, disabled rows, bulk actions, and page-change reset', async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    const onBulkExport = vi.fn();

    const page0 = makePage({
      number: 0,
      content: [
        { id: '1', name: 'Alpha' },
        { id: '2', name: 'Beta', disabled: true },
        { id: '3', name: 'Gamma' },
      ],
    });

    const { container, rerender } = render(
      <DataGrid
        aria-label="Selectable items"
        data={page0}
        columns={columns}
        getRowId={getRowId}
        selection={{
          mode: 'multiple',
          isRowDisabled: (row) => Boolean(row.disabled),
          selectAllLabel: 'Select all items',
          getRowLabel: (row) => `Select ${row.name}`,
          onChange: onSelectionChange,
          renderBulkActions: (ctx) => (
            <Button variant="secondary" onPress={() => onBulkExport(ctx.selectedIds)}>
              Export ({ctx.selectedCount})
            </Button>
          ),
        }}
      />,
    );

    expect(screen.queryByRole('region', { name: 'Bulk actions' })).not.toBeInTheDocument();

    const disabledCheckbox = screen.getByRole('checkbox', { name: 'Select Beta' });
    expect(disabledCheckbox).toBeDisabled();

    await user.click(screen.getByRole('checkbox', { name: 'Select Alpha' }));
    expect(onSelectionChange).toHaveBeenLastCalledWith(new Set(['1']));
    expect(screen.getByRole('region', { name: 'Bulk actions' })).toBeInTheDocument();
    expect(screen.getByText('1 selected')).toBeInTheDocument();

    // Select all should select only non-disabled rows ('1' and '3')
    await user.click(screen.getByRole('checkbox', { name: 'Select all items' }));
    expect(onSelectionChange).toHaveBeenLastCalledWith(new Set(['1', '3']));

    await user.click(screen.getByRole('button', { name: 'Export (2)' }));
    expect(onBulkExport).toHaveBeenCalledWith(['1', '3']);

    const a11y = await axe(container);
    expect(a11y.violations).toEqual([]);

    // Moving to another page resets current-page selection
    rerender(
      <DataGrid
        aria-label="Selectable items"
        data={makePage({ number: 1, content: [{ id: '4', name: 'Delta' }] })}
        columns={columns}
        getRowId={getRowId}
        selection={{
          mode: 'multiple',
          isRowDisabled: (row) => Boolean(row.disabled),
          selectAllLabel: 'Select all items',
          getRowLabel: (row) => `Select ${row.name}`,
          onChange: onSelectionChange,
          renderBulkActions: (ctx) => (
            <Button variant="secondary" onPress={() => onBulkExport(ctx.selectedIds)}>
              Export ({ctx.selectedCount})
            </Button>
          ),
        }}
      />,
    );

    expect(screen.queryByRole('region', { name: 'Bulk actions' })).not.toBeInTheDocument();
  });

  it('hides table and pagination for loading, error, and empty states with zero axe violations', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    const { container, rerender } = render(
      <DataGrid
        aria-label="Sample items"
        data={undefined}
        columns={columns}
        getRowId={getRowId}
        pagination={{ onPageChange: vi.fn() }}
        isLoading
        loadingState={{ label: 'Loading sample items' }}
        errorState={{ title: 'Load failed', onRetry }}
        emptyState={{ title: 'Nothing found' }}
      />,
    );

    expect(screen.getByRole('status', { name: 'Loading sample items' })).toBeInTheDocument();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Table pagination' })).not.toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);

    rerender(
      <DataGrid
        aria-label="Sample items"
        data={undefined}
        columns={columns}
        getRowId={getRowId}
        pagination={{ onPageChange: vi.fn() }}
        isError
        errorState={{ title: 'Load failed', onRetry }}
        emptyState={{ title: 'Nothing found' }}
      />,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect((await axe(container)).violations).toEqual([]);

    rerender(
      <DataGrid
        aria-label="Sample items"
        data={makePage({ content: [], number: 0, totalElements: 0, totalPages: 0 })}
        columns={columns}
        getRowId={getRowId}
        pagination={{ onPageChange: vi.fn() }}
        emptyState={{ title: 'Nothing found' }}
      />,
    );

    expect(screen.getByText('Nothing found')).toBeInTheDocument();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });

  it('recovers from out-of-range pages and keeps rows visible on refetch error', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const onRetry = vi.fn();

    const { rerender } = render(
      <DataGrid
        aria-label="Sample items"
        data={makePage({ content: [], number: 7, totalElements: 23, totalPages: 3 })}
        columns={columns}
        getRowId={getRowId}
        pagination={{ onPageChange }}
        emptyState={{ title: 'Nothing found' }}
      />,
    );

    expect(screen.queryByText('Nothing found')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Go to last page' }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    rerender(
      <DataGrid
        aria-label="Sample items"
        data={makePage()}
        columns={columns}
        getRowId={getRowId}
        pagination={{ onPageChange }}
        isError
        errorState={{ title: 'Load failed', onRetry }}
      />,
    );

    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not refresh');
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('marks numeric and tabularNums columns with tabular alignment attributes', async () => {
    const numericColumns: readonly DataGridColumn<SampleItem>[] = [
      {
        id: 'reference',
        header: 'Reference',
        isRowHeader: true,
        tabularNums: true,
        cell: (item) => `REF-${item.id}`,
      },
      {
        id: 'amount',
        header: 'Amount',
        numeric: true,
        cell: () => '$1,250.00',
      },
    ];

    const { container } = render(
      <DataGrid
        aria-label="Numeric sample"
        data={makePage({ content: [{ id: '1', name: 'Alpha' }] })}
        columns={numericColumns}
        getRowId={getRowId}
      />,
    );

    const amountCell = screen.getByRole('gridcell', { name: '$1,250.00' });
    expect(amountCell).toHaveAttribute('data-numeric', 'true');
    expect(amountCell).toHaveAttribute('data-tabular', 'true');

    const refCell = screen.getByRole('rowheader', { name: 'REF-1' });
    expect(refCell).toHaveAttribute('data-tabular', 'true');
    expect(refCell).not.toHaveAttribute('data-numeric');

    expect((await axe(container)).violations).toEqual([]);
  });
});
