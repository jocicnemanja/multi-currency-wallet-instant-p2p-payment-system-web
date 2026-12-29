import { Badge, Button, type DataGridColumn } from '@repo/ui';
import type { TransactionSortField } from '../model/transaction';
import styles from './transaction-list.module.css';
import type { TransactionRowView } from './transaction-list-presenter';

export interface CreateTransactionTableColumnsOptions {
  readonly pendingStatusId: string | null;
  readonly onInspect: (id: string) => void;
  readonly onAdvanceStatus: (id: string) => void;
}

export function createTransactionTableColumns({
  pendingStatusId,
  onInspect,
  onAdvanceStatus,
}: CreateTransactionTableColumnsOptions): readonly DataGridColumn<
  TransactionRowView,
  TransactionSortField
>[] {
  return [
    {
      id: 'referenceCode',
      header: 'Reference',
      isRowHeader: true,
      sortable: true,
      tabularNums: true,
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
      numeric: true,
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
      tabularNums: true,
      cell: (row) => row.dateLabel,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (row) => (
        <div className={styles.rowActions}>
          <Button
            variant="ghost"
            aria-label={`Inspect ${row.referenceCode}`}
            onPress={() => onInspect(row.id)}
          >
            Inspect
          </Button>
          {row.statusActionLabel ? (
            <Button
              variant="secondary"
              aria-label={`${row.statusActionLabel} ${row.referenceCode}`}
              isDisabled={pendingStatusId === row.id}
              onPress={() => onAdvanceStatus(row.id)}
            >
              {pendingStatusId === row.id ? 'Saving…' : row.statusActionLabel}
            </Button>
          ) : (
            <span className={styles.subText}>Final</span>
          )}
        </div>
      ),
    },
  ];
}
