import type { ReactNode } from 'react';

export const DEFAULT_PAGE_SIZES = [5, 10, 20, 50] as const;

export type DataGridAlign = 'left' | 'center' | 'right';
export type DataGridSortDirection = 'asc' | 'desc';
export type DataGridSelectionMode = 'single' | 'multiple';

/**
 * Standard 0-based paginated data contract (structurally compatible with Spring Data `Page<T>`).
 */
export interface DataGridPage<T> {
  readonly content: readonly T[];
  /** Zero-based index of the current page (>= 0). */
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
  readonly width?: string | number;
  readonly minWidth?: string | number;
  /** At least one column should be marked as row header for screen readers. */
  readonly isRowHeader?: boolean;
  readonly sortable?: boolean;
  /** Overrides `id` as the field emitted by `sorting.onChange`. */
  readonly sortKey?: TSortKey;
}

export interface DataGridSort<TSortKey extends string = string> {
  readonly field: TSortKey;
  readonly direction: DataGridSortDirection;
}

export interface DataGridSortingConfig<TSortKey extends string = string> {
  readonly value: DataGridSort<TSortKey> | null;
  readonly onChange: (next: DataGridSort<TSortKey>) => void;
}

export interface DataGridSelectionContext {
  /** Resolved IDs of currently selected rows on the active page. */
  readonly selectedIds: readonly string[];
  readonly selectedCount: number;
  readonly isAllSelected: boolean;
  readonly clearSelection: () => void;
}

export interface DataGridSelectionConfig<T> {
  readonly mode: DataGridSelectionMode;
  /** Optional controlled selection set; when omitted, DataGrid manages selection internally. */
  readonly selectedIds?: ReadonlySet<string>;
  readonly onChange?: (selectedIds: ReadonlySet<string>) => void;
  readonly isRowDisabled?: (row: T) => boolean;
  /** Extra key (e.g. filter hash) that clears selection in addition to page changes. */
  readonly resetKey?: string | number;
  readonly selectAllLabel?: string;
  readonly getRowLabel?: (row: T) => string;
  readonly renderBulkActions?: (ctx: DataGridSelectionContext) => ReactNode;
}

export interface DataGridPaginationConfig {
  /** Called with a zero-based page index (>= 0). */
  readonly onPageChange: (nextPageIndex: number) => void;
  readonly pageSizeOptions?: readonly number[];
  readonly onPageSizeChange?: (nextPageSize: number) => void;
  readonly variant?: 'full' | 'compact';
}

export interface DataGridLoadingStateConfig {
  readonly rows?: number;
  readonly label?: string;
}

export interface DataGridEmptyStateConfig {
  readonly title?: string;
  readonly description?: string;
  readonly icon?: ReactNode;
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
