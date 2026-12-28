import type { ReactElement } from 'react';
import { Button, FormField, SearchInput } from '@repo/ui';
import type { TransactionFilterCriteria } from '../model/transaction';
import styles from './transaction-list.module.css';
import type { TransactionFilterOptions } from './transaction-list-presenter';

const FILTER_FIELDS = [
  { key: 'status', label: 'Status' },
  { key: 'direction', label: 'Direction' },
  { key: 'category', label: 'Category' },
  { key: 'currency', label: 'Currency' },
] as const;

export interface TransactionFilterBarProps {
  readonly search: string;
  readonly values: TransactionFilterCriteria;
  readonly options: TransactionFilterOptions;
  readonly hasActiveFilters: boolean;
  readonly onSearchChange: (value: string) => void;
  readonly onFilterChange: (key: keyof TransactionFilterCriteria, value: string) => void;
  readonly onReset: () => void;
}

export function TransactionFilterBar({
  search,
  values,
  options,
  hasActiveFilters,
  onSearchChange,
  onFilterChange,
  onReset,
}: TransactionFilterBarProps): ReactElement {
  return (
    <div className={styles.toolbar} role="search" aria-label="Filter transactions">
      <div className={styles.searchGroup}>
        <SearchInput
          value={search}
          placeholder="Reference, counterparty, description..."
          onSearchChange={onSearchChange}
        />
      </div>

      {FILTER_FIELDS.map(({ key, label }) => (
        <FormField.Root key={key}>
          <FormField.Label htmlFor={`transaction-${key}-filter`}>{label}</FormField.Label>
          <FormField.Select
            id={`transaction-${key}-filter`}
            className={styles.filterSelect}
            options={options[key]}
            value={values[key]}
            onChange={(value) => onFilterChange(key, value)}
          />
        </FormField.Root>
      ))}

      {hasActiveFilters ? (
        <Button variant="ghost" onPress={onReset}>
          Reset filters
        </Button>
      ) : null}
    </div>
  );
}
