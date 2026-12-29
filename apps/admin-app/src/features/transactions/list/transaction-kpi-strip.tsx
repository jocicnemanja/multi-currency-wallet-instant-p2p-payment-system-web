import type { ReactElement } from 'react';
import { Card, Skeleton } from '@repo/ui';
import styles from './transaction-list.module.css';
import type { TransactionSummaryView } from './transaction-list-presenter';

export interface TransactionKpiStripProps {
  readonly summaries: readonly TransactionSummaryView[];
  readonly isLoading?: boolean;
}

const SKELETON_CARD_COUNT = 3;

export function TransactionKpiStrip({
  summaries,
  isLoading = false,
}: TransactionKpiStripProps): ReactElement | null {
  if (isLoading && summaries.length === 0) {
    return (
      <section
        aria-label="Loading page totals"
        aria-busy="true"
        className={styles.summaryGrid}
      >
        {Array.from({ length: SKELETON_CARD_COUNT }).map((_, index) => (
          <Card.Root key={`kpi-skeleton-${index}`}>
            <Card.Header>
              <div className={styles.summaryHeaderRow}>
                <Skeleton variant="text" width="3.5rem" />
                <Skeleton variant="text" width="7rem" />
              </div>
            </Card.Header>
            <Card.Body>
              <div className={styles.summaryMetrics}>
                <div className={styles.metricItem}>
                  <span className={styles.metricLabel}>Inflow</span>
                  <Skeleton variant="text" width="5rem" />
                </div>
                <div className={styles.metricItem}>
                  <span className={styles.metricLabel}>Outflow</span>
                  <Skeleton variant="text" width="5rem" />
                </div>
                <div className={styles.metricItem}>
                  <span className={styles.metricLabel}>Net</span>
                  <Skeleton variant="text" width="5rem" />
                </div>
              </div>
            </Card.Body>
          </Card.Root>
        ))}
      </section>
    );
  }

  if (summaries.length === 0) {
    return null;
  }

  return (
    <section aria-label="Page totals by currency" className={styles.summaryGrid}>
      {summaries.map((summary) => (
        <Card.Root key={summary.currency}>
          <Card.Header>
            <div className={styles.summaryHeaderRow}>
              <span>{summary.currency}</span>
              <span className={styles.summaryHint}>{summary.rowsLabel}</span>
            </div>
          </Card.Header>
          <Card.Body>
            <div className={styles.summaryMetrics}>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>Inflow</span>
                <span className={styles.amount} data-tone="success">
                  {summary.inflowLabel}
                </span>
              </div>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>Outflow</span>
                <span className={styles.amount} data-tone="danger">
                  {summary.outflowLabel}
                </span>
              </div>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>Net</span>
                <span className={styles.amount}>{summary.netLabel}</span>
              </div>
            </div>
          </Card.Body>
        </Card.Root>
      ))}
    </section>
  );
}
