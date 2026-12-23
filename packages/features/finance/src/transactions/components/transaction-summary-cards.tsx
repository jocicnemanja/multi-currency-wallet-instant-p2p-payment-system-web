import { formatCurrency } from '@repo/utils';
import { Card } from '@repo/ui';
import type { ReactElement } from 'react';
import type { TransactionSummary } from '../types/transaction.model';
import type { PageTotals } from '../utils/transaction-calculations';

export interface TransactionSummaryCardsProps {
  readonly summary: TransactionSummary;
  readonly pageTotals: PageTotals;
}

export function TransactionSummaryCards({
  summary,
  pageTotals,
}: TransactionSummaryCardsProps): ReactElement {
  return (
    <section
      aria-label="Transaction summaries"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(14rem, 1fr))',
        gap: 'var(--primitive-space-4)',
      }}
    >
      <Card.Root>
        <Card.Header>Filtered Inflow (Server)</Card.Header>
        <Card.Body>{formatCurrency(summary.totalInflow)}</Card.Body>
      </Card.Root>

      <Card.Root>
        <Card.Header>Filtered Outflow (Server)</Card.Header>
        <Card.Body>{formatCurrency(summary.totalOutflow)}</Card.Body>
      </Card.Root>

      <Card.Root>
        <Card.Header>Net Balance (Server)</Card.Header>
        <Card.Body>{formatCurrency(summary.net)}</Card.Body>
      </Card.Root>

      <Card.Root>
        <Card.Header>Current Page Scope ({pageTotals.pageCount} rows)</Card.Header>
        <Card.Body>
          In: {formatCurrency(pageTotals.pageInflow)} · Out: {formatCurrency(pageTotals.pageOutflow)}
        </Card.Body>
      </Card.Root>
    </section>
  );
}
