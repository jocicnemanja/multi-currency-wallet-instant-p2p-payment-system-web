import type { ReactElement, ReactNode } from 'react';

import type { SortState } from '../../hooks/use-sorting';
import { Button } from '../button/button';
import {
  DataTable,
  type DataTableAlign,
  type DataTableEmptyStateProps,
  type DataTableErrorStateProps,
  type DataTableLoadingStateProps,
  type DataTableSortDescriptor,
} from '../data-table/data-table';
import styles from './data-grid.module.css';

export const DEFAULT_PAGE_SIZES = [5, 10, 20, 50] as const;

export interface DataGridPage<T> {
  readonly content: readonly T[];
  /** Zero-based page index matching Spring Data `Pageable`. */
  readonly number: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly first: boolean;
  readonly last: boolean;
}

export interface DataGridColumn<T> {
  /** Also the field passed to `onSortChange` when the column is sortable. */
  readonly id: string;
  readonly header: string;
  readonly cell: (row: T) => ReactNode;
  readonly allowsSorting?: boolean;
  /** At least one column must be the row header, for screen readers. */
  readonly isRowHeader?: boolean;
  readonly align?: DataTableAlign;
}

export interface DataGridProps<T> {
  readonly 'aria-label': string;
  readonly pageData: DataGridPage<T> | undefined;
  readonly columns: readonly DataGridColumn<T>[];
  readonly getRowId: (row: T) => string;
  readonly pageSize: number;
  readonly pageSizeOptions?: readonly number[];
  /** Called with a zero-based page index matching Spring Data `Pageable`. */
  readonly onPageChange: (zeroBasedPage: number) => void;
  readonly onPageSizeChange?: (nextSize: number) => void;
  readonly sort?: SortState | null;
  readonly onSortChange?: (field: string) => void;
  readonly isLoading?: boolean;
  readonly isFetching?: boolean;
  readonly isError?: boolean;
  readonly loading?: Omit<DataTableLoadingStateProps, 'columns'>;
  readonly error?: DataTableErrorStateProps;
  readonly empty?: DataTableEmptyStateProps;
  readonly className?: string;
  readonly tableClassName?: string;
}

function toSortDescriptor(sort: SortState | null | undefined): DataTableSortDescriptor | undefined {
  if (!sort) {
    return undefined;
  }
  return {
    column: sort.field,
    direction: sort.direction === 'asc' ? 'ascending' : 'descending',
  };
}

export function DataGrid<T>({
  'aria-label': ariaLabel,
  pageData,
  columns,
  getRowId,
  pageSize,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  onPageChange,
  onPageSizeChange,
  sort,
  onSortChange,
  isLoading = false,
  isFetching = false,
  isError = false,
  loading,
  error,
  empty,
  className,
  tableClassName,
}: DataGridProps<T>): ReactElement {
  const zeroBasedPage = pageData?.number ?? 0;
  const resolvedPageSize = pageData?.size ?? pageSize;
  const totalPages = pageData?.totalPages ?? 0;
  const totalElements = pageData?.totalElements ?? 0;
  const rows = pageData?.content ?? [];
  const isEmpty = rows.length === 0;
  // The requested page no longer exists, but earlier pages still have results.
  const isPageOutOfRange = isEmpty && totalPages > 0;
  const hasRefetchError = isError && pageData !== undefined;
  const startIndex = totalElements === 0 ? 0 : zeroBasedPage * resolvedPageSize + 1;
  const endIndex = Math.min((zeroBasedPage + 1) * resolvedPageSize, totalElements);

  const sortDescriptor = toSortDescriptor(sort);

  return (
    <DataTable.Root
      className={className}
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError && !pageData}
      isEmpty={isEmpty}
    >
      <DataTable.LoadingState
        rows={loading?.rows ?? Math.min(pageSize, 6)}
        columns={columns.length}
        label={loading?.label}
      />
      <DataTable.ErrorState {...error} />
      {isPageOutOfRange ? (
        <DataTable.EmptyState
          title="No results on this page"
          description={`Results end at page ${totalPages}.`}
          action={
            <Button variant="secondary" onPress={() => onPageChange(totalPages - 1)}>
              Go to last page
            </Button>
          }
        />
      ) : (
        <DataTable.EmptyState {...empty} />
      )}

      {hasRefetchError ? (
        <div className={styles.refetchError} role="alert">
          <span>Could not refresh. Showing previously loaded data.</span>
          {error?.onRetry ? (
            <Button variant="secondary" onPress={error.onRetry}>
              {error.retryLabel ?? 'Retry'}
            </Button>
          ) : null}
        </div>
      ) : null}

      <DataTable.Table
        aria-label={ariaLabel}
        className={tableClassName}
        sortDescriptor={sortDescriptor}
        onSortChange={
          onSortChange ? (descriptor) => onSortChange(String(descriptor.column)) : undefined
        }
      >
        <DataTable.Header>
          {columns.map((column) => (
            <DataTable.Column
              key={column.id}
              id={column.id}
              isRowHeader={column.isRowHeader}
              allowsSorting={column.allowsSorting}
              align={column.align}
            >
              {column.header}
            </DataTable.Column>
          ))}
        </DataTable.Header>
        <DataTable.Body>
          {rows.map((row) => {
            const rowId = getRowId(row);
            return (
              <DataTable.Row key={rowId} id={rowId}>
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

      <DataTable.Pagination
        page={zeroBasedPage + 1}
        totalPages={totalPages}
        totalCount={totalElements}
        startIndex={startIndex}
        endIndex={endIndex}
        hasPreviousPage={Boolean(pageData && !pageData.first)}
        hasNextPage={Boolean(pageData && !pageData.last)}
        onPageChange={(oneBasedNextPage) => onPageChange(Math.max(0, oneBasedNextPage - 1))}
        pageSize={resolvedPageSize}
        pageSizeOptions={onPageSizeChange ? pageSizeOptions : undefined}
        onPageSizeChange={onPageSizeChange}
      />
    </DataTable.Root>
  );
}
