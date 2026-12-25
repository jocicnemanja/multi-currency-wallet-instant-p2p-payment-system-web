import type { ReactElement, ReactNode } from 'react';
import { Button } from '../button/button';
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
            <div key={`skeleton-cell-${rowIdx}-${colIdx}`} className={styles.skeletonBar} />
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
  return (
    <div className={styles.stateBox} role="status">
      <h3 className={styles.stateTitle}>{title}</h3>
      {description ? <p className={styles.stateDescription}>{description}</p> : null}
      {action ? <div className={styles.stateAction}>{action}</div> : null}
    </div>
  );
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
