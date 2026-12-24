import type { ReactElement } from 'react';
import { formatCurrency, formatLocalDate } from '@repo/utils';
import { Button, Checkbox, DataTable } from '@repo/ui';
import type { Transaction } from '../types/transaction.model';

export interface TransactionRowProps {
  readonly transaction: Transaction;
  readonly isSelected: boolean;
  readonly onToggleSelect: (id: string) => void;
  readonly onInspect: (id: string) => void;
}

export function TransactionRow({
  transaction,
  isSelected,
  onToggleSelect,
  onInspect,
}: TransactionRowProps): ReactElement {
  return (
    <DataTable.Row id={transaction.id} isSelected={isSelected}>
      <DataTable.Cell>
        <Checkbox
          aria-label={`Select ${transaction.referenceCode}`}
          isSelected={isSelected}
          onChange={() => onToggleSelect(transaction.id)}
        />
      </DataTable.Cell>
      <DataTable.Cell>{transaction.referenceCode}</DataTable.Cell>
      <DataTable.Cell>{transaction.description}</DataTable.Cell>
      <DataTable.Cell>{transaction.counterpartyName ?? '—'}</DataTable.Cell>
      <DataTable.Cell>{transaction.status}</DataTable.Cell>
      <DataTable.Cell>{formatLocalDate(transaction.occurredAt)}</DataTable.Cell>
      <DataTable.Cell align="right">
        {transaction.direction === 'DEBIT' ? '−' : '+'}
        {formatCurrency(transaction.amount)}
      </DataTable.Cell>
      <DataTable.Cell align="right">
        <Button variant="ghost" onPress={() => onInspect(transaction.id)}>
          Inspect
        </Button>
      </DataTable.Cell>
    </DataTable.Row>
  );
}
