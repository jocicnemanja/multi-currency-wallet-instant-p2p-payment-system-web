import { Badge, Button, type DataGridColumn } from '@repo/ui';
import type { WalletSortField } from '../model/wallet';
import styles from './wallet-list.module.css';
import type { WalletRowView } from './wallet-list-presenter';

export interface CreateWalletTableColumnsOptions {
  readonly pendingStatusIds: ReadonlySet<string>;
  readonly onInspect: (id: string) => void;
  readonly onToggleStatus: (id: string) => void;
}

export function createWalletTableColumns({
  pendingStatusIds,
  onInspect,
  onToggleStatus,
}: CreateWalletTableColumnsOptions): readonly DataGridColumn<WalletRowView, WalletSortField>[] {
  return [
    {
      id: 'walletCode',
      header: 'Wallet',
      isRowHeader: true,
      sortable: true,
      tabularNums: true,
      cell: (row) => (
        <div className={styles.primaryCell}>
          <code className={styles.walletCode}>{row.walletCode}</code>
          <span className={styles.subText}>{row.label}</span>
        </div>
      ),
    },
    {
      id: 'ownerName',
      header: 'Owner',
      sortable: true,
      cell: (row) => row.ownerName,
    },
    {
      id: 'accountType',
      header: 'Type',
      sortable: true,
      cell: (row) => <Badge tone={row.accountTypeTone}>{row.accountTypeLabel}</Badge>,
    },
    {
      id: 'availableBalanceMinor',
      header: 'Available',
      sortable: true,
      numeric: true,
      align: 'right',
      cell: (row) => <span className={styles.amount}>{row.availableBalanceLabel}</span>,
    },
    {
      id: 'reservedBalanceMinor',
      header: 'Reserved',
      sortable: true,
      numeric: true,
      align: 'right',
      cell: (row) => <span className={styles.amount}>{row.reservedBalanceLabel}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      sortable: true,
      cell: (row) => <Badge tone={row.statusTone}>{row.statusLabel}</Badge>,
    },
    {
      id: 'updatedAt',
      header: 'Updated',
      sortable: true,
      tabularNums: true,
      cell: (row) => row.updatedAtLabel,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (row) => {
        const isPending = pendingStatusIds.has(row.id);
        return (
          <div className={styles.rowActions}>
            <Button
              variant="ghost"
              aria-label={`Inspect ${row.walletCode}`}
              onPress={() => onInspect(row.id)}
            >
              Inspect
            </Button>
            {row.statusActionLabel ? (
              <Button
                variant="secondary"
                aria-label={`${row.statusActionLabel} ${row.walletCode}`}
                isDisabled={isPending}
                onPress={() => onToggleStatus(row.id)}
              >
                {isPending ? 'Saving…' : row.statusActionLabel}
              </Button>
            ) : (
              <span className={styles.subText}>Closed</span>
            )}
          </div>
        );
      },
    },
  ];
}
