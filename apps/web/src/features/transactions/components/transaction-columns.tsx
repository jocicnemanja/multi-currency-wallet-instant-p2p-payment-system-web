import { Badge, Button, type DataGridColumn } from '@repo/ui';
import styles from '../transactions-page.module.css';
import type { TransactionRowView, TransactionSortField } from '../types/transaction.types';

export interface CreateTransactionColumnsOptions {
  readonly onInspect: (id: string) => void;
}

export function createTransactionColumns({
  onInspect,
}: CreateTransactionColumnsOptions): readonly DataGridColumn<
  TransactionRowView,
  TransactionSortField
>[] {
  return [
    {
      id: 'referenceCode',
      header: 'Reference',
      isRowHeader: true,
      sortable: true,
      cell: (row) => (
        <div className={styles.primaryCell}>
          <code className={styles.refCode}>{row.referenceCode}</code>
          <span className={styles.subText}>{row.description}</span>
        </div>
      ),
    },
    {
      id: 'counterpartyName',
      header: 'Counterparty',
      sortable: true,
      cell: (row) => row.counterparty,
    },
    {
      id: 'category',
      header: 'Category',
      sortable: true,
      cell: (row) => <Badge>{row.categoryLabel}</Badge>,
    },
    {
      id: 'amountMinor',
      header: 'Amount',
      sortable: true,
      align: 'right',
      cell: (row) => (
        <span className={styles.amount} data-tone={row.amountTone}>
          {row.signedAmountLabel}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      cell: (row) => <Badge tone={row.statusTone}>{row.statusLabel}</Badge>,
    },
    {
      id: 'occurredAt',
      header: 'Date',
      sortable: true,
      cell: (row) => row.dateLabel,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (row) => (
        <Button
          variant="ghost"
          aria-label={`Inspect ${row.referenceCode}`}
          onPress={() => onInspect(row.id)}
        >
          Inspect
        </Button>
      ),
    },
  ];
}
