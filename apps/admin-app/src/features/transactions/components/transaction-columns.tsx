import { Button } from '@repo/ui';

import type { DataGridColumn } from '../../../components/data-grid/data-grid';
import { formatMoney } from '../../../domain/money';
import { useAdvanceTransactionStatusMutation } from '../api/transaction-queries';
import {
  formatTransactionDate,
  getAvailableStatusAction,
  getTransactionCategoryLabel,
  getTransactionStatusLabel,
} from '../domain/transaction-rules';
import type { Transaction, TransactionStatus } from '../types/transaction';
import styles from './transactions-page.module.css';

const STATUS_BADGE_CLASS: Record<TransactionStatus, string | undefined> = {
  POSTED: styles.badgePosted,
  PENDING: styles.badgePending,
  FAILED: styles.badgeFailed,
  REVERSED: styles.badgeReversed,
};

function TransactionStatusPill({ status }: { readonly status: TransactionStatus }) {
  return (
    <span className={`${styles.badge} ${STATUS_BADGE_CLASS[status]}`}>
      {getTransactionStatusLabel(status)}
    </span>
  );
}

function TransactionAmount({ transaction }: { readonly transaction: Transaction }) {
  const isCredit = transaction.direction === 'CREDIT';
  return (
    <span className={isCredit ? styles.amountCredit : styles.amountDebit}>
      {isCredit ? '+' : '−'}
      {formatMoney(transaction.amount)}
    </span>
  );
}

function TransactionStatusAction({ transaction }: { readonly transaction: Transaction }) {
  const advanceStatusMutation = useAdvanceTransactionStatusMutation();
  const action = getAvailableStatusAction(transaction.status);

  if (!action) {
    return <span className={styles.mutedText}>Final</span>;
  }
  return (
    <Button
      variant="secondary"
      isDisabled={advanceStatusMutation.isPending}
      onPress={() => advanceStatusMutation.mutate(transaction.id)}
    >
      {advanceStatusMutation.isPending ? 'Saving...' : action.label}
    </Button>
  );
}

export const TRANSACTION_COLUMNS: readonly DataGridColumn<Transaction>[] = [
  {
    id: 'referenceCode',
    header: 'Reference',
    isRowHeader: true,
    allowsSorting: true,
    cell: (transaction) => (
      <div className={styles.primaryCell}>
        <code className={styles.refCode}>{transaction.referenceCode}</code>
        <span className={styles.subText}>{transaction.description}</span>
      </div>
    ),
  },
  {
    id: 'counterpartyName',
    header: 'Counterparty',
    allowsSorting: true,
    cell: (transaction) => transaction.counterpartyName,
  },
  {
    id: 'category',
    header: 'Category',
    allowsSorting: true,
    cell: (transaction) => (
      <span className={styles.categoryPill}>
        {getTransactionCategoryLabel(transaction.category)}
      </span>
    ),
  },
  {
    id: 'amountMinor',
    header: 'Amount',
    allowsSorting: true,
    align: 'right',
    cell: (transaction) => <TransactionAmount transaction={transaction} />,
  },
  {
    id: 'status',
    header: 'Status',
    allowsSorting: true,
    cell: (transaction) => <TransactionStatusPill status={transaction.status} />,
  },
  {
    id: 'occurredAt',
    header: 'Date',
    allowsSorting: true,
    cell: (transaction) => formatTransactionDate(transaction.occurredAt),
  },
  {
    id: 'actions',
    header: 'Action',
    align: 'right',
    cell: (transaction) => <TransactionStatusAction transaction={transaction} />,
  },
];
