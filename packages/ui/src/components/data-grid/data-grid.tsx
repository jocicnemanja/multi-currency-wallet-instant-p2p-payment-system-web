import type { CSSProperties, ReactElement } from 'react';
import {
  Cell as AriaCell,
  Column as AriaColumn,
  Row as AriaRow,
  Table as AriaTable,
  TableBody as AriaTableBody,
  TableHeader as AriaTableHeader,
  type SortDescriptor as AriaSortDescriptor,
} from 'react-aria-components';
import { DEFAULT_PAGE_SIZES } from '../../hooks/table-params';
import { Button } from '../button/button';
import { Checkbox } from '../checkbox/checkbox';
import { DataGridPaginationBar } from './data-grid-pagination';
import {
  DataGridBulkActionBar,
  DataGridEmptyView,
  DataGridErrorView,
  DataGridLoadingView,
} from './data-grid-states';
import styles from './data-grid.module.css';
import { useGridPagination } from './hooks/use-grid-pagination';
import { useGridSelection } from './hooks/use-grid-selection';
import type {
  DataGridAlign,
  DataGridColumn,
  DataGridPage,
  DataGridProps,
  DataGridSort,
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

function getColumnAlign<T, TSortKey extends string>(
  column: DataGridColumn<T, TSortKey>,
): DataGridAlign {
  return column.align ?? (column.numeric ? 'right' : 'left');
}

function getAlignClass(align: DataGridAlign): string | undefined {
  if (align === 'right') {
    return styles.alignRight;
  }
  if (align === 'center') {
    return styles.alignCenter;
  }
  return styles.alignLeft;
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
): AriaSortDescriptor | undefined {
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
  const isReady = viewState === 'ready';

  const sortDescriptor = toSortDescriptor(
    sorting?.value,
    columns as readonly DataGridColumn<never, TSortKey>[],
  );

  const handleSortChange = (descriptor: AriaSortDescriptor) => {
    if (!sorting) {
      return;
    }
    const columnId = String(descriptor.column);
    const column = columns.find((col) => col.id === columnId);
    if (!column?.sortable) {
      return;
    }
    sorting.onSort((column.sortKey ?? column.id) as TSortKey);
  };

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(' ')}
      data-status={viewState}
      data-fetching={(isRefetching && isReady) || undefined}
    >
      {isRefetching && isReady ? (
        <div className={styles.fetchingBadge} role="status" aria-live="polite">
          Syncing…
        </div>
      ) : null}

      {toolbar ? <div className={styles.toolbar}>{toolbar}</div> : null}

      {isReady && selection?.renderBulkActions ? (
        <DataGridBulkActionBar
          selectedCount={gridSelection.context.selectedCount}
          onClearSelection={gridSelection.context.clearSelection}
        >
          {selection.renderBulkActions(gridSelection.context)}
        </DataGridBulkActionBar>
      ) : null}

      {viewState === 'loading' ? (
        <DataGridLoadingView
          rows={loadingState?.rows ?? Math.min(paginationState.pageSize, 8)}
          columns={totalColumnCount}
          label={loadingState?.label}
        />
      ) : null}

      {viewState === 'error' ? (
        <DataGridErrorView
          title={errorState?.title}
          description={errorState?.description}
          retryLabel={errorState?.retryLabel}
          onRetry={errorState?.onRetry}
        />
      ) : null}

      {viewState === 'out-of-range' ? (
        <DataGridEmptyView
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
      ) : null}

      {viewState === 'empty' ? (
        <DataGridEmptyView
          title={emptyState?.title}
          description={emptyState?.description}
          action={emptyState?.action}
        />
      ) : null}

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

      {isReady ? (
        <div className={styles.tableWrapper}>
          <AriaTable
            aria-label={ariaLabel}
            className={[styles.table, tableClassName].filter(Boolean).join(' ')}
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
            <AriaTableHeader className={styles.thead}>
              {gridSelection.isEnabled ? (
                <AriaColumn id="__selection" className={[styles.column, styles.selectionColumn].join(' ')}>
                  {selection?.mode === 'multiple' ? (
                    <Checkbox
                      slot="selection"
                      aria-label={selection.selectAllLabel ?? 'Select all rows on this page'}
                    />
                  ) : (
                    <span className={styles.srOnly}>Select</span>
                  )}
                </AriaColumn>
              ) : null}

              {columns.map((column, index) => {
                const colStyle: CSSProperties | undefined =
                  column.width !== undefined || column.minWidth !== undefined
                    ? { width: column.width, minWidth: column.minWidth }
                    : undefined;

                return (
                  <AriaColumn
                    key={column.id}
                    id={column.id}
                    isRowHeader={column.isRowHeader ?? (!hasExplicitRowHeader && index === 0)}
                    allowsSorting={column.sortable}
                    style={colStyle}
                    className={[
                      styles.column,
                      column.sortable ? styles.columnSortable : undefined,
                      getAlignClass(getColumnAlign(column)),
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {({ sortDirection }) => (
                      <span className={styles.columnContent}>
                        <span>{column.header}</span>
                        {column.sortable ? (
                          <span
                            className={
                              sortDirection
                                ? styles.sortIndicatorActive
                                : styles.sortIndicatorInactive
                            }
                            aria-hidden="true"
                          >
                            {sortDirection === 'ascending'
                              ? '↑'
                              : sortDirection === 'descending'
                                ? '↓'
                                : '↕'}
                          </span>
                        ) : null}
                      </span>
                    )}
                  </AriaColumn>
                );
              })}
            </AriaTableHeader>

            <AriaTableBody className={styles.tbody}>
              {rows.map((row) => {
                const rowId = getRowId(row);
                const isSelected = gridSelection.context.selectedIds.includes(rowId);

                return (
                  <AriaRow
                    key={rowId}
                    id={rowId}
                    data-selected={isSelected || undefined}
                    className={[styles.row, getRowClassName?.(row)].filter(Boolean).join(' ')}
                  >
                    {gridSelection.isEnabled ? (
                      <AriaCell className={[styles.cell, styles.selectionCell].join(' ')}>
                        <Checkbox
                          slot="selection"
                          aria-label={selection?.getRowLabel?.(row) ?? `Select row ${rowId}`}
                        />
                      </AriaCell>
                    ) : null}

                    {columns.map((column) => (
                      <AriaCell
                        key={column.id}
                        data-numeric={column.numeric || undefined}
                        data-tabular={column.numeric || column.tabularNums || undefined}
                        className={[
                          styles.cell,
                          getAlignClass(getColumnAlign(column)),
                          column.numeric ? styles.numericCell : undefined,
                          column.numeric || column.tabularNums ? styles.tabularNums : undefined,
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {column.cell(row)}
                      </AriaCell>
                    ))}
                  </AriaRow>
                );
              })}
            </AriaTableBody>
          </AriaTable>
        </div>
      ) : null}

      {isReady && pagination ? (
        <DataGridPaginationBar
          state={paginationState}
          onPageChange={pagination.onPageChange}
          pageSizeOptions={
            pagination.onPageSizeChange
              ? (pagination.pageSizeOptions ?? DEFAULT_PAGE_SIZES)
              : undefined
          }
          onPageSizeChange={pagination.onPageSizeChange}
        />
      ) : null}

      {footer ? <div className={styles.footer}>{footer}</div> : null}
    </div>
  );
}
