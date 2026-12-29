import type { ReactNode } from 'react';
import type { SortDirection, SortState } from '../../hooks/table-params';

export type DataGridAlign = 'left' | 'center' | 'right';
export type DataGridSortDirection = SortDirection;
export type DataGridSort<TSortKey extends string = string> = SortState<TSortKey>;
export type DataGridSelectionMode = 'single' | 'multiple';

export interface DataGridPage<T> {
  readonly content: readonly T[];
  readonly number: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}

export interface DataGridColumn<T, TSortKey extends string = string> {
  readonly id: string;
  readonly header: ReactNode;
  readonly cell: (row: T) => ReactNode;
  readonly align?: DataGridAlign;
  /** Formats numeric/monetary columns with `tabular-nums`, `nowrap`, and default right alignment. */
  readonly numeric?: boolean;
  /** Applies `font-variant-numeric: tabular-nums` without changing column alignment (e.g., dates or reference codes). */
  readonly tabularNums?: boolean;
  readonly width?: string | number;
  readonly minWidth?: string | number;
  readonly isRowHeader?: boolean;
  readonly sortable?: boolean;
  readonly sortKey?: TSortKey;
}

export interface DataGridSortingConfig<TSortKey extends string = string> {
  readonly value: DataGridSort<TSortKey> | null;
  /** Reports the requested field; the owner of `value` decides the next sort state. */
  readonly onSort: (field: TSortKey) => void;
}

export interface DataGridSelectionContext {
  readonly selectedIds: readonly string[];
  readonly selectedCount: number;
  readonly isAllSelected: boolean;
  readonly clearSelection: () => void;
}

export interface DataGridSelectionConfig<T> {
  readonly mode: DataGridSelectionMode;
  readonly selectedIds?: ReadonlySet<string>;
  readonly onChange?: (selectedIds: ReadonlySet<string>) => void;
  readonly isRowDisabled?: (row: T) => boolean;
  readonly resetKey?: string | number;
  readonly selectAllLabel?: string;
  readonly getRowLabel?: (row: T) => string;
  readonly renderBulkActions?: (ctx: DataGridSelectionContext) => ReactNode;
}

export interface DataGridPaginationConfig {
  readonly onPageChange: (nextPageIndex: number) => void;
  readonly pageSizeOptions?: readonly number[];
  readonly onPageSizeChange?: (nextPageSize: number) => void;
}

export interface DataGridLoadingStateConfig {
  readonly rows?: number;
  readonly label?: string;
}

export interface DataGridEmptyStateConfig {
  readonly title?: string;
  readonly description?: string;
  readonly action?: ReactNode;
}

export interface DataGridErrorStateConfig {
  readonly title?: string;
  readonly description?: string;
  readonly retryLabel?: string;
  readonly onRetry?: () => void;
}

export interface DataGridProps<T, TSortKey extends string = string> {
  readonly 'aria-label': string;
  readonly data: DataGridPage<T> | undefined;
  readonly columns: readonly DataGridColumn<T, TSortKey>[];
  readonly getRowId: (row: T) => string;
  readonly pagination?: DataGridPaginationConfig;
  readonly sorting?: DataGridSortingConfig<TSortKey>;
  readonly selection?: DataGridSelectionConfig<T>;
  readonly onRowAction?: (row: T) => void;
  readonly getRowClassName?: (row: T) => string | undefined;
  readonly isLoading?: boolean;
  readonly isFetching?: boolean;
  readonly isError?: boolean;
  readonly loadingState?: DataGridLoadingStateConfig;
  readonly emptyState?: DataGridEmptyStateConfig;
  readonly errorState?: DataGridErrorStateConfig;
  readonly toolbar?: ReactNode;
  readonly footer?: ReactNode;
  readonly className?: string;
  readonly tableClassName?: string;
}
