import type { CSSProperties, ReactElement } from 'react';
import { Button } from '../button/button';
import { Checkbox } from '../checkbox/checkbox';
import { DataTable, type DataTableSortDescriptor } from '../data-table/data-table';
import styles from './data-grid.module.css';
import { useGridPagination } from './hooks/use-grid-pagination';
import { useGridSelection } from './hooks/use-grid-selection';
import {
  DEFAULT_PAGE_SIZES,
  type DataGridColumn,
  type DataGridPage,
  type DataGridProps,
  type DataGridSort,
  type DataGridSortDirection,
} from './types';

type DataGridViewState = 'loading' | 'error' | 'empty' | 'out-of-range' | 'ready';

interface ResolveDataGridStateInput<T> {
  readonly data: DataGridPage<T> | undefined;
  readonly isLoading: boolean;
  readonly isFetching: boolean;
  readonly isError: boolean;
}

interface ResolvedDataGridState {
  readonly viewState: DataGridViewState;
  readonly isRefetching: boolean;
  readonly hasRefetchError: boolean;
}

/**
 * Resolves the active DataGrid view state without mixing initial load,
 * background refetch, and out-of-range empty pages.
 */
function resolveDataGridState<T>({
  data,
  isLoading,
  isFetching,
  isError,
}: ResolveDataGridStateInput<T>): ResolvedDataGridState {
  const hasData = data !== undefined;
  const itemCount = data?.content.length ?? 0;
  const totalPages = data?.totalPages ?? 0;

  if (isLoading && !hasData) {
    return { viewState: 'loading', isRefetching: false, hasRefetchError: false };
  }

  if (isError && !hasData) {
    return { viewState: 'error', isRefetching: false, hasRefetchError: false };
  }

  if (itemCount === 0) {
    if (totalPages > 0) {
      return {
        viewState: 'out-of-range',
        isRefetching: isFetching,
        hasRefetchError: isError && hasData,
      };
    }
    return {
      viewState: 'empty',
      isRefetching: isFetching,
      hasRefetchError: isError && hasData,
    };
  }

  return {
    viewState: 'ready',
    isRefetching: isFetching,
    hasRefetchError: isError && hasData,
  };
}

function toSortDescriptor<TSortKey extends string>(
  sort: DataGridSort<TSortKey> | null | undefined,
  columns: readonly DataGridColumn<never, TSortKey>[],
): DataTableSortDescriptor | undefined {
  if (!sort) {
    return undefined;
  }
  const matchingColumn = columns.find((col) => (col.sortKey ?? col.id) === sort.field);
  return {
    column: matchingColumn?.id ?? sort.field,
    direction: sort.direction === 'asc' ? 'ascending' : 'descending',
  };
}

export function DataGrid<T, TSortKey extends string = string>({
  'aria-label': ariaLabel,
  data,
  columns,
  getRowId,
  pagination,
  sorting,
  selection,
  onRowAction,
  getRowClassName,
  isLoading = false,
  isFetching = false,
  isError = false,
  loadingState,
  emptyState,
  errorState,
  toolbar,
  footer,
  className,
  tableClassName,
}: DataGridProps<T, TSortKey>): ReactElement {
  const rows = data?.content ?? [];
  const paginationState = useGridPagination(data);
  const { viewState, isRefetching, hasRefetchError } = resolveDataGridState({
    data,
    isLoading,
    isFetching,
    isError,
  });

  const gridSelection = useGridSelection(
    rows,
    getRowId,
    paginationState.pageIndex,
    paginationState.pageSize,
    selection,
  );

  const hasExplicitRowHeader = columns.some((col) => col.isRowHeader);
  const totalColumnCount = columns.length + (gridSelection.isEnabled ? 1 : 0);

  const sortDescriptor = toSortDescriptor(
    sorting?.value,
    columns as readonly DataGridColumn<never, TSortKey>[],
  );

  const handleSortChange = (descriptor: DataTableSortDescriptor) => {
    if (!sorting) {
      return;
    }
    const columnId = String(descriptor.column);
    const column = columns.find((col) => col.id === columnId);
    if (!column?.sortable) {
      return;
    }
    const field = (column.sortKey ?? column.id) as TSortKey;
    const nextDirection: DataGridSortDirection =
      sorting.value?.field === field && sorting.value.direction === 'asc' ? 'desc' : 'asc';
    sorting.onChange({ field, direction: nextDirection });
  };

  return (
    <DataTable.Root
      className={className}
      isLoading={viewState === 'loading'}
      isFetching={isRefetching}
      isError={viewState === 'error'}
      isEmpty={viewState === 'empty' || viewState === 'out-of-range'}
    >
      {toolbar ? <DataTable.Toolbar>{toolbar}</DataTable.Toolbar> : null}

      {selection?.renderBulkActions ? (
        <DataTable.BulkActionBar
          selectedCount={gridSelection.context.selectedCount}
          onClearSelection={gridSelection.context.clearSelection}
        >
          {selection.renderBulkActions(gridSelection.context)}
        </DataTable.BulkActionBar>
      ) : null}

      <DataTable.LoadingState
        rows={loadingState?.rows ?? Math.min(paginationState.pageSize, 8)}
        columns={totalColumnCount}
        label={loadingState?.label}
      />

      <DataTable.ErrorState
        title={errorState?.title}
        description={errorState?.description}
        retryLabel={errorState?.retryLabel}
        onRetry={errorState?.onRetry}
      />

      {viewState === 'out-of-range' ? (
        <DataTable.EmptyState
          title="No results on this page"
          description={`Results end at page ${paginationState.totalPages}.`}
          action={
            pagination ? (
              <Button
                variant="secondary"
                onPress={() => pagination.onPageChange(Math.max(0, paginationState.totalPages - 1))}
              >
                Go to last page
              </Button>
            ) : undefined
          }
        />
      ) : (
        <DataTable.EmptyState
          title={emptyState?.title}
          description={emptyState?.description}
          action={emptyState?.action}
        />
      )}

      {hasRefetchError ? (
        <div className={styles.refetchError} role="alert">
          <span>Could not refresh. Showing previously loaded data.</span>
          {errorState?.onRetry ? (
            <Button variant="secondary" onPress={errorState.onRetry}>
              {errorState.retryLabel ?? 'Retry'}
            </Button>
          ) : null}
        </div>
      ) : null}

      <DataTable.Table
        aria-label={ariaLabel}
        className={tableClassName}
        sortDescriptor={sortDescriptor}
        onSortChange={sorting ? handleSortChange : undefined}
        selectionMode={selection?.mode}
        selectionBehavior={selection ? 'toggle' : undefined}
        selectedKeys={gridSelection.selectedKeys}
        disabledKeys={gridSelection.disabledKeys}
        onSelectionChange={selection ? gridSelection.onSelectionChange : undefined}
        onRowAction={
          onRowAction
            ? (key) => {
                const matched = rows.find((row) => getRowId(row) === String(key));
                if (matched) {
                  onRowAction(matched);
                }
              }
            : undefined
        }
      >
        <DataTable.Header>
          {gridSelection.isEnabled ? (
            <DataTable.Column id="__selection" className={styles.selectionColumn}>
              {selection?.mode === 'multiple' ? (
                <Checkbox
                  slot="selection"
                  aria-label={selection.selectAllLabel ?? 'Select all rows on this page'}
                />
              ) : (
                <span className={styles.srOnly}>Select</span>
              )}
            </DataTable.Column>
          ) : null}

          {columns.map((column, index) => {
            const colStyle: CSSProperties | undefined =
              column.width !== undefined || column.minWidth !== undefined
                ? { width: column.width, minWidth: column.minWidth }
                : undefined;

            return (
              <DataTable.Column
                key={column.id}
                id={column.id}
                isRowHeader={column.isRowHeader ?? (!hasExplicitRowHeader && index === 0)}
                allowsSorting={column.sortable}
                align={column.align}
                style={colStyle}
              >
                {column.header}
              </DataTable.Column>
            );
          })}
        </DataTable.Header>

        <DataTable.Body>
          {rows.map((row) => {
            const rowId = getRowId(row);
            const isSelected = gridSelection.context.selectedIds.includes(rowId);

            return (
              <DataTable.Row
                key={rowId}
                id={rowId}
                isSelected={isSelected}
                className={getRowClassName?.(row)}
              >
                {gridSelection.isEnabled ? (
                  <DataTable.Cell className={styles.selectionCell}>
                    <Checkbox
                      slot="selection"
                      aria-label={selection?.getRowLabel?.(row) ?? `Select row ${rowId}`}
                    />
                  </DataTable.Cell>
                ) : null}

                {columns.map((column) => (
                  <DataTable.Cell key={column.id} align={column.align}>
                    {column.cell(row)}
                  </DataTable.Cell>
                ))}
              </DataTable.Row>
            );
          })}
        </DataTable.Body>
      </DataTable.Table>

      {pagination ? (
        <DataTable.Pagination
          page={paginationState.pageIndex + 1}
          totalPages={paginationState.totalPages}
          totalCount={paginationState.totalItems}
          startIndex={paginationState.startIndex}
          endIndex={paginationState.endIndex}
          hasPreviousPage={paginationState.hasPreviousPage}
          hasNextPage={paginationState.hasNextPage}
          onPageChange={(oneBasedNextPage) =>
            pagination.onPageChange(Math.max(0, oneBasedNextPage - 1))
          }
          pageSize={paginationState.pageSize}
          pageSizeOptions={
            pagination.onPageSizeChange
              ? (pagination.pageSizeOptions ?? DEFAULT_PAGE_SIZES)
              : undefined
          }
          onPageSizeChange={pagination.onPageSizeChange}
        />
      ) : null}

      {footer ? <div className={styles.footer}>{footer}</div> : null}
    </DataTable.Root>
  );
}
