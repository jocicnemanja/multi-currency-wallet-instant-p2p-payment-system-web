import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { DataTable } from './data-table';

beforeAll(() => {
  if (typeof globalThis.CSS === 'undefined' || typeof globalThis.CSS.escape !== 'function') {
    Object.defineProperty(globalThis, 'CSS', {
      value: { escape: (value: string) => value.replace(/([^\w-])/g, '\\$1') },
      writable: true,
    });
  }
});

describe('DataTable (React Aria compound table)', () => {
  it('renders accessible React Aria table with sorting, pagination, and bulk actions', async () => {
    const onPageChange = vi.fn();
    const onClearSelection = vi.fn();
    const onSortChange = vi.fn();
    const user = userEvent.setup();

    const { container } = render(
      <DataTable.Root>
        <DataTable.Toolbar>
          <span>Toolbar</span>
        </DataTable.Toolbar>
        <DataTable.BulkActionBar selectedCount={2} onClearSelection={onClearSelection}>
          <span>Export</span>
        </DataTable.BulkActionBar>
        <DataTable.Table
          aria-label="Sample transactions"
          sortDescriptor={{ column: 'amount', direction: 'descending' }}
          onSortChange={onSortChange}
        >
          <DataTable.Header>
            <DataTable.Column id="description" isRowHeader>
              Description
            </DataTable.Column>
            <DataTable.Column id="amount" allowsSorting align="right">
              Amount
            </DataTable.Column>
          </DataTable.Header>
          <DataTable.Body>
            <DataTable.Row id="row-1" isSelected>
              <DataTable.Cell>Cloud hosting</DataTable.Cell>
              <DataTable.Cell align="right">$45.00</DataTable.Cell>
            </DataTable.Row>
          </DataTable.Body>
        </DataTable.Table>
        <DataTable.Pagination
          page={1}
          totalPages={3}
          totalCount={75}
          startIndex={1}
          endIndex={25}
          hasPreviousPage={false}
          hasNextPage
          onPageChange={onPageChange}
        />
      </DataTable.Root>,
    );

    expect(screen.getByRole('grid', { name: 'Sample transactions' })).toBeTruthy();

    await user.click(screen.getByRole('columnheader', { name: /Amount/ }));
    expect(onSortChange).toHaveBeenCalledWith({ column: 'amount', direction: 'ascending' });

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    await user.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(onClearSelection).toHaveBeenCalledTimes(1);

    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it('automatically manages loading, error, empty, and ready states from DataTable.Root', async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();

    function renderTable(props: { isLoading?: boolean; isError?: boolean; isEmpty?: boolean }) {
      return (
        <DataTable.Root {...props}>
          <DataTable.Toolbar>
            <span>Filters toolbar</span>
          </DataTable.Toolbar>
          <DataTable.LoadingState rows={3} columns={2} label="Loading rows" />
          <DataTable.ErrorState
            title="Load failed"
            description="Network error"
            onRetry={onRetry}
          />
          <DataTable.EmptyState title="Nothing here" description="Try another query." />
          <DataTable.Table aria-label="Managed table">
            <DataTable.Header>
              <DataTable.Column id="name" isRowHeader>
                Name
              </DataTable.Column>
            </DataTable.Header>
            <DataTable.Body>
              <DataTable.Row id="1">
                <DataTable.Cell>Item 1</DataTable.Cell>
              </DataTable.Row>
            </DataTable.Body>
          </DataTable.Table>
          <DataTable.Pagination
            page={1}
            totalPages={1}
            totalCount={1}
            startIndex={1}
            endIndex={1}
            hasPreviousPage={false}
            hasNextPage={false}
            onPageChange={vi.fn()}
          />
        </DataTable.Root>
      );
    }

    // Loading takes precedence over error and empty
    const { rerender, container } = render(
      renderTable({ isLoading: true, isError: true, isEmpty: true }),
    );
    expect(screen.getByText('Filters toolbar')).toBeTruthy();
    expect(screen.getByRole('status', { name: 'Loading rows' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText('Nothing here')).toBeNull();
    expect(screen.queryByRole('grid')).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'Table pagination' })).toBeNull();
    expect((await axe(container)).violations).toEqual([]);

    // Error takes precedence over empty
    rerender(renderTable({ isLoading: false, isError: true, isEmpty: true }));
    expect(screen.getByText('Filters toolbar')).toBeTruthy();
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Load failed')).toBeTruthy();
    expect(screen.queryByRole('status', { name: 'Loading rows' })).toBeNull();
    expect(screen.queryByText('Nothing here')).toBeNull();
    expect(screen.queryByRole('grid')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect((await axe(container)).violations).toEqual([]);

    // Empty state
    rerender(renderTable({ isLoading: false, isError: false, isEmpty: true }));
    expect(screen.getByText('Filters toolbar')).toBeTruthy();
    expect(screen.getByText('Nothing here')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('grid')).toBeNull();
    expect((await axe(container)).violations).toEqual([]);

    // Ready state shows table & pagination, hides state slots
    rerender(renderTable({ isLoading: false, isError: false, isEmpty: false }));
    expect(screen.getByRole('grid', { name: 'Managed table' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Table pagination' })).toBeTruthy();
    expect(screen.queryByRole('status', { name: 'Loading rows' })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText('Nothing here')).toBeNull();
  });
});
