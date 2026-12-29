import type { ReactElement, ReactNode } from 'react';
import { Button } from '../button/button';
import { EmptyState } from '../empty-state/empty-state';
import { Skeleton } from '../skeleton/skeleton';
import styles from './data-grid.module.css';

export interface DataGridBulkActionBarProps {
  readonly selectedCount: number;
  readonly onClearSelection: () => void;
  readonly children: ReactNode;
}

export function DataGridBulkActionBar({
  selectedCount,
  onClearSelection,
  children,
}: DataGridBulkActionBarProps): ReactElement | null {
  if (selectedCount === 0) {
    return null;
  }
  return (
    <div role="region" aria-label="Bulk actions" className={styles.bulkActionBar}>
      <span className={styles.tabularNums}>{selectedCount} selected</span>
      <div className={styles.bulkActions}>
        {children}
        <Button variant="ghost" onPress={onClearSelection}>
          Clear selection
        </Button>
      </div>
    </div>
  );
}

export interface DataGridLoadingViewProps {
  readonly rows: number;
  readonly columns: number;
  readonly label?: string;
}

export function DataGridLoadingView({
  rows,
  columns,
  label = 'Loading table data…',
}: DataGridLoadingViewProps): ReactElement {
  return (
    <div className={styles.loadingState} role="status" aria-live="polite" aria-label={label}>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={`skeleton-row-${rowIdx}`} className={styles.skeletonRow}>
          {Array.from({ length: columns }).map((__, colIdx) => (
            <Skeleton key={`skeleton-cell-${rowIdx}-${colIdx}`} variant="text" />
          ))}
        </div>
      ))}
    </div>
  );
}

export interface DataGridEmptyViewProps {
  readonly title?: string;
  readonly description?: string;
  readonly action?: ReactNode;
}

export function DataGridEmptyView({
  title = 'No results found',
  description,
  action,
}: DataGridEmptyViewProps): ReactElement {
  return <EmptyState role="status" title={title} description={description} action={action} />;
}

export interface DataGridErrorViewProps {
  readonly title?: string;
  readonly description?: string;
  readonly retryLabel?: string;
  readonly onRetry?: () => void;
}

export function DataGridErrorView({
  title = 'Something went wrong',
  description,
  retryLabel = 'Retry',
  onRetry,
}: DataGridErrorViewProps): ReactElement {
  return (
    <EmptyState
      role="alert"
      title={title}
      description={description}
      action={
        onRetry ? (
          <Button variant="primary" onPress={onRetry}>
            {retryLabel}
          </Button>
        ) : undefined
      }
    />
  );
}
