import type { ReactElement } from 'react';
import { Button } from '../button/button';
import styles from './data-grid.module.css';
import type { GridPaginationState } from './hooks/use-grid-pagination';

export interface DataGridPaginationBarProps {
  readonly state: GridPaginationState;
  readonly onPageChange: (nextPageIndex: number) => void;
  readonly pageSizeOptions?: readonly number[];
  readonly onPageSizeChange?: (nextPageSize: number) => void;
}

export function DataGridPaginationBar({
  state,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
}: DataGridPaginationBarProps): ReactElement {
  const displayPage = state.totalPages === 0 ? 0 : state.pageIndex + 1;

  return (
    <nav className={styles.pagination} aria-label="Table pagination">
      <span className={styles.paginationSummary}>
        {state.totalItems > 0
          ? `Showing ${state.startIndex}–${state.endIndex} of ${state.totalItems}`
          : '0 results'}
      </span>
      <div className={styles.paginationControls}>
        {pageSizeOptions && onPageSizeChange ? (
          <label className={styles.pageSizeLabel}>
            <span>Rows</span>
            <select
              aria-label="Rows per page"
              className={styles.pageSizeSelect}
              value={state.pageSize}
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
          isDisabled={!state.hasPreviousPage}
          onPress={() => onPageChange(Math.max(0, state.pageIndex - 1))}
        >
          Previous
        </Button>
        <span aria-current="page">
          Page {displayPage} of {state.totalPages}
        </span>
        <Button
          variant="secondary"
          isDisabled={!state.hasNextPage}
          onPress={() => onPageChange(state.pageIndex + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
