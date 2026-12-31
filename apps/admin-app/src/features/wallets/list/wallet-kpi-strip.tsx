import type { ReactElement } from 'react';
import { Card, Skeleton } from '@repo/ui';
import styles from './wallet-list.module.css';
import type { WalletSummaryView } from './wallet-list-presenter';

export interface WalletKpiStripProps {
  readonly summaries: readonly WalletSummaryView[];
  readonly isLoading?: boolean;
}

const SKELETON_CARD_COUNT = 3;

export function WalletKpiStrip({
  summaries,
  isLoading = false,
}: WalletKpiStripProps): ReactElement | null {
  if (isLoading && summaries.length === 0) {
    return (
      <section
        aria-label="Loading wallet balance totals"
        aria-busy="true"
        className={styles.summaryGrid}
      >
        {Array.from({ length: SKELETON_CARD_COUNT }).map((_, index) => (
          <Card.Root key={`wallet-kpi-skeleton-${index}`}>
            <Card.Header>
              <div className={styles.summaryHeaderRow}>
                <Skeleton variant="text" width="3.5rem" />
                <Skeleton variant="text" width="7rem" />
              </div>
            </Card.Header>
            <Card.Body>
              <div className={styles.summaryMetrics}>
                <div className={styles.metricItem}>
                  <span className={styles.metricLabel}>Available</span>
                  <Skeleton variant="text" width="5rem" />
                </div>
                <div className={styles.metricItem}>
                  <span className={styles.metricLabel}>Reserved</span>
                  <Skeleton variant="text" width="5rem" />
                </div>
                <div className={styles.metricItem}>
                  <span className={styles.metricLabel}>Total</span>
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
    <section aria-label="Page balances by currency" className={styles.summaryGrid}>
      {summaries.map((summary) => (
        <Card.Root key={summary.currency}>
          <Card.Header>
            <div className={styles.summaryHeaderRow}>
              <span>{summary.currency}</span>
              <span className={styles.summaryHint}>{summary.walletsLabel}</span>
            </div>
          </Card.Header>
          <Card.Body>
            <div className={styles.summaryMetrics}>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>Available</span>
                <span className={styles.amount}>{summary.availableLabel}</span>
              </div>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>Reserved</span>
                <span className={styles.amount}>{summary.reservedLabel}</span>
              </div>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>Total</span>
                <span className={styles.amount}>{summary.totalLabel}</span>
              </div>
            </div>
          </Card.Body>
        </Card.Root>
      ))}
    </section>
  );
}
