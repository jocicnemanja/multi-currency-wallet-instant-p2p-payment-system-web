import type { HTMLAttributes, ReactElement, ReactNode } from 'react';
import {
  Cell as AriaCell,
  Column as AriaColumn,
  Row as AriaRow,
  Table as AriaTable,
  TableBody as AriaTableBody,
  TableHeader as AriaTableHeader,
  type CellProps as AriaCellProps,
  type ColumnProps as AriaColumnProps,
  type RowProps as AriaRowProps,
  type SortDescriptor as AriaSortDescriptor,
  type TableBodyProps as AriaTableBodyProps,
  type TableHeaderProps as AriaTableHeaderProps,
  type TableProps as AriaTableProps,
} from 'react-aria-components';
import { Button } from '../button/button';
import {
  DataTableContext,
  useDataTableContext,
  type DataTableStatus,
} from './data-table-context';
import styles from './data-table.module.css';

export type { DataTableStatus };
export type DataTableSortDescriptor = AriaSortDescriptor;
export type DataTableAlign = 'left' | 'center' | 'right';

export interface DataTableRootProps extends HTMLAttributes<HTMLDivElement> {
  readonly isLoading?: boolean;
  readonly isFetching?: boolean;
  readonly isError?: boolean;
  readonly isEmpty?: boolean;
  readonly children: ReactNode;
}

export interface DataTableSlotProps extends HTMLAttributes<HTMLDivElement> {
  readonly children: ReactNode;
}

export interface DataTableBulkActionBarProps extends HTMLAttributes<HTMLDivElement> {
  readonly selectedCount: number;
  readonly onClearSelection: () => void;
  readonly children: ReactNode;
}

export interface DataTableTableProps extends Omit<AriaTableProps, 'className' | 'children'> {
  readonly 'aria-label': string;
  readonly className?: string;
  readonly children: ReactNode;
}

export interface DataTableHeaderProps<T extends object = object>
  extends Omit<AriaTableHeaderProps<T>, 'className'> {
  readonly className?: string;
}

export interface DataTableColumnProps extends Omit<AriaColumnProps, 'className' | 'children'> {
  readonly align?: DataTableAlign;
  readonly className?: string;
  readonly children: ReactNode;
}

export interface DataTableBodyProps<T extends object = object>
  extends Omit<AriaTableBodyProps<T>, 'className'> {
  readonly className?: string;
}

export interface DataTableRowProps<T extends object = object>
  extends Omit<AriaRowProps<T>, 'className'> {
  readonly isSelected?: boolean;
  readonly className?: string;
}

export interface DataTableCellProps extends Omit<AriaCellProps, 'className' | 'children'> {
  readonly align?: DataTableAlign;
  readonly className?: string;
  readonly children: ReactNode;
}

export interface DataTablePaginationProps {
  readonly page: number;
  readonly totalPages: number;
  readonly totalCount: number;
  readonly startIndex: number;
  readonly endIndex: number;
  readonly hasPreviousPage: boolean;
  readonly hasNextPage: boolean;
  readonly onPageChange: (nextPage: number) => void;
  readonly pageSize?: number;
  readonly pageSizeOptions?: readonly number[];
  readonly onPageSizeChange?: (nextSize: number) => void;
}

export interface DataTableLoadingStateProps {
  readonly rows?: number;
  readonly columns?: number;
  readonly label?: string;
}

export interface DataTableEmptyStateProps {
  readonly title?: string;
  readonly description?: string;
  readonly action?: ReactNode;
}

export interface DataTableErrorStateProps {
  readonly title?: string;
  readonly description?: string;
  readonly onRetry?: () => void;
  readonly retryLabel?: string;
}

function getAlignClass(align: DataTableAlign | undefined): string | undefined {
  if (align === 'right') {
    return styles.alignRight;
  }
  if (align === 'center') {
    return styles.alignCenter;
  }
  return styles.alignLeft;
}

function DataTableRoot({
  isLoading,
  isFetching = false,
  isError,
  isEmpty,
  className,
  children,
  ...props
}: DataTableRootProps): ReactElement {
  const isManaged =
    isLoading !== undefined || isError !== undefined || isEmpty !== undefined;
  const resolvedLoading = Boolean(isLoading);
  const resolvedError = Boolean(isError);
  const resolvedEmpty = Boolean(isEmpty);

  const status: DataTableStatus = resolvedLoading
    ? 'loading'
    : resolvedError
      ? 'error'
      : resolvedEmpty
        ? 'empty'
        : 'ready';

  return (
    <DataTableContext
      value={{
        isLoading: resolvedLoading,
        isFetching,
        isError: resolvedError,
        isEmpty: resolvedEmpty,
        status,
        isManaged,
      }}
    >
      <div
        {...props}
        className={[styles.root, className].filter(Boolean).join(' ')}
        data-status={status}
        data-fetching={(isFetching && status === 'ready') || undefined}
      >
        {isFetching && status === 'ready' ? (
          <div className={styles.fetchingBadge} role="status" aria-live="polite">
            Syncing…
          </div>
        ) : null}
        {children}
      </div>
    </DataTableContext>
  );
}

function DataTableToolbar({ className, children, ...props }: DataTableSlotProps): ReactElement {
  return (
    <div {...props} className={[styles.toolbar, className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

function DataTableBulkActionBar({
  selectedCount,
  onClearSelection,
  className,
  children,
  ...props
}: DataTableBulkActionBarProps): ReactElement | null {
  const { status } = useDataTableContext();
  if (status !== 'ready' || selectedCount === 0) {
    return null;
  }
  return (
    <div
      {...props}
      role="region"
      aria-label="Bulk actions"
      className={[styles.bulkActionBar, className].filter(Boolean).join(' ')}
    >
      <span>{selectedCount} selected</span>
      <div className={styles.bulkActions}>
        {children}
        <Button variant="ghost" onPress={onClearSelection}>
          Clear selection
        </Button>
      </div>
    </div>
  );
}

function DataTableTable({
  className,
  children,
  ...props
}: DataTableTableProps): ReactElement | null {
  const { isLoading, status } = useDataTableContext();
  if (status !== 'ready') {
    return null;
  }
  return (
    <div className={styles.tableWrapper}>
      <AriaTable
        {...props}
        aria-busy={isLoading || undefined}
        className={[styles.table, className].filter(Boolean).join(' ')}
      >
        {children}
      </AriaTable>
    </div>
  );
}

function DataTableHeader<T extends object = object>({
  className,
  ...props
}: DataTableHeaderProps<T>): ReactElement {
  return (
    <AriaTableHeader
      {...props}
      className={[styles.thead, className].filter(Boolean).join(' ')}
    />
  );
}

function DataTableColumn({
  align = 'left',
  allowsSorting,
  className,
  children,
  ...props
}: DataTableColumnProps): ReactElement {
  return (
    <AriaColumn
      {...props}
      allowsSorting={allowsSorting}
      className={[
        styles.column,
        allowsSorting ? styles.columnSortable : undefined,
        getAlignClass(align),
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {({ sortDirection }) => (
        <span className={styles.columnContent}>
          <span>{children}</span>
          {allowsSorting ? (
            <span
              className={
                sortDirection ? styles.sortIndicatorActive : styles.sortIndicatorInactive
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
}

function DataTableBody<T extends object = object>({
  className,
  ...props
}: DataTableBodyProps<T>): ReactElement {
  return (
    <AriaTableBody
      {...props}
      className={[styles.tbody, className].filter(Boolean).join(' ')}
    />
  );
}

function DataTableRow<T extends object = object>({
  isSelected = false,
  className,
  ...props
}: DataTableRowProps<T>): ReactElement {
  return (
    <AriaRow
      {...props}
      data-selected={isSelected || undefined}
      className={[styles.row, className].filter(Boolean).join(' ')}
    />
  );
}

function DataTableCell({
  align = 'left',
  className,
  children,
  ...props
}: DataTableCellProps): ReactElement {
  return (
    <AriaCell
      {...props}
      className={[styles.cell, getAlignClass(align), className].filter(Boolean).join(' ')}
    >
      {children}
    </AriaCell>
  );
}

function DataTablePagination({
  page,
  totalPages,
  totalCount,
  startIndex,
  endIndex,
  hasPreviousPage,
  hasNextPage,
  onPageChange,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
}: DataTablePaginationProps): ReactElement | null {
  const { status } = useDataTableContext();
  if (status !== 'ready') {
    return null;
  }
  return (
    <nav className={styles.pagination} aria-label="Table pagination">
      <span className={styles.paginationSummary}>
        {totalCount > 0 ? `Showing ${startIndex}–${endIndex} of ${totalCount}` : '0 results'}
      </span>
      <div className={styles.paginationControls}>
        {pageSize !== undefined && pageSizeOptions && onPageSizeChange ? (
          <label className={styles.pageSizeLabel}>
            <span>Rows</span>
            <select
              aria-label="Rows per page"
              className={styles.pageSizeSelect}
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <Button
          variant="secondary"
          isDisabled={!hasPreviousPage}
          onPress={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <span aria-current="page">
          Page {totalPages === 0 ? 0 : page} of {totalPages}
        </span>
        <Button
          variant="secondary"
          isDisabled={!hasNextPage}
          onPress={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}

function DataTableLoadingState({
  rows = 5,
  columns = 5,
  label = 'Loading table data…',
}: DataTableLoadingStateProps): ReactElement | null {
  const { status, isManaged } = useDataTableContext();
  if (isManaged && status !== 'loading') {
    return null;
  }
  return (
    <div className={styles.loadingState} role="status" aria-live="polite" aria-label={label}>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={`skeleton-row-${rowIdx}`} className={styles.skeletonRow}>
          {Array.from({ length: columns }).map((__, colIdx) => (
            <div key={`skeleton-cell-${rowIdx}-${colIdx}`} className={styles.skeletonBar} />
          ))}
        </div>
      ))}
    </div>
  );
}

function DataTableEmptyState({
  title = 'No results found',
  description,
  action,
}: DataTableEmptyStateProps): ReactElement | null {
  const { status, isManaged } = useDataTableContext();
  if (isManaged && status !== 'empty') {
    return null;
  }
  return (
    <div className={styles.stateBox} role="status">
      <h3 className={styles.stateTitle}>{title}</h3>
      {description ? <p className={styles.stateDescription}>{description}</p> : null}
      {action ? <div className={styles.stateAction}>{action}</div> : null}
    </div>
  );
}

function DataTableErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
  retryLabel = 'Retry',
}: DataTableErrorStateProps): ReactElement | null {
  const { status, isManaged } = useDataTableContext();
  if (isManaged && status !== 'error') {
    return null;
  }
  return (
    <div className={styles.stateBox} role="alert">
      <h3 className={styles.stateTitle}>{title}</h3>
      {description ? <p className={styles.stateDescription}>{description}</p> : null}
      {onRetry ? (
        <div className={styles.stateAction}>
          <Button variant="primary" onPress={onRetry}>
            {retryLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export const DataTable = {
  Root: DataTableRoot,
  Toolbar: DataTableToolbar,
  BulkActionBar: DataTableBulkActionBar,
  Table: DataTableTable,
  Header: DataTableHeader,
  Column: DataTableColumn,
  Body: DataTableBody,
  Row: DataTableRow,
  Cell: DataTableCell,
  Pagination: DataTablePagination,
  LoadingState: DataTableLoadingState,
  EmptyState: DataTableEmptyState,
  ErrorState: DataTableErrorState,
};
