import type { ReactElement } from 'react';
import { Button, FormField } from '@repo/ui';
import type { TransactionFilters } from '../types/transaction.filters';
import type { TransactionDirection, TransactionStatus } from '../types/transaction.model';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'REVERSED', label: 'Reversed' },
] as const;

const DIRECTION_OPTIONS = [
  { value: 'all', label: 'All directions' },
  { value: 'CREDIT', label: 'Credit (Inflow)' },
  { value: 'DEBIT', label: 'Debit (Outflow)' },
] as const;

export interface TransactionsFilterProps {
  readonly filters: TransactionFilters;
  readonly hasActiveFilters: boolean;
  readonly onStatusChange: (status: TransactionStatus | 'all') => void;
  readonly onDirectionChange: (direction: TransactionDirection | 'all') => void;
  readonly onResetFilters: () => void;
}

export function TransactionsFilter({
  filters,
  hasActiveFilters,
  onStatusChange,
  onDirectionChange,
  onResetFilters,
}: TransactionsFilterProps): ReactElement {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '0.75rem' }}>
      <FormField.Root>
        <FormField.Label htmlFor="transaction-status-filter">Status</FormField.Label>
        <FormField.Select
          id="transaction-status-filter"
          options={STATUS_OPTIONS}
          value={filters.status}
          onChange={(event) => onStatusChange(event.target.value as TransactionStatus | 'all')}
        />
      </FormField.Root>

      <FormField.Root>
        <FormField.Label htmlFor="transaction-direction-filter">Direction</FormField.Label>
        <FormField.Select
          id="transaction-direction-filter"
          options={DIRECTION_OPTIONS}
          value={filters.direction}
          onChange={(event) =>
            onDirectionChange(event.target.value as TransactionDirection | 'all')
          }
        />
      </FormField.Root>

      {hasActiveFilters ? (
        <Button variant="ghost" onPress={onResetFilters}>
          Reset filters
        </Button>
      ) : null}
    </div>
  );
}
