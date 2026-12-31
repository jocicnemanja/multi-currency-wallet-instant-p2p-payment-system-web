import type { ReactElement } from 'react';
import { Button, FormField, SearchInput } from '@repo/ui';
import type { WalletFilterCriteria } from '../model/wallet';
import styles from './wallet-list.module.css';
import type { WalletFilterOptions } from './wallet-list-presenter';

const FILTER_FIELDS = [
  { key: 'status', label: 'Status' },
  { key: 'accountType', label: 'Account type' },
  { key: 'currency', label: 'Currency' },
] as const;

export interface WalletFilterBarProps {
  readonly search: string;
  readonly values: WalletFilterCriteria;
  readonly options: WalletFilterOptions;
  readonly hasActiveFilters: boolean;
  readonly onSearchChange: (value: string) => void;
  readonly onFilterChange: (key: keyof WalletFilterCriteria, value: string) => void;
  readonly onReset: () => void;
}

export function WalletFilterBar({
  search,
  values,
  options,
  hasActiveFilters,
  onSearchChange,
  onFilterChange,
  onReset,
}: WalletFilterBarProps): ReactElement {
  return (
    <div className={styles.toolbar} role="search" aria-label="Filter wallets">
      <div className={styles.searchGroup}>
        <SearchInput
          value={search}
          placeholder="Wallet code, label, owner..."
          onSearchChange={onSearchChange}
        />
      </div>

      {FILTER_FIELDS.map(({ key, label }) => (
        <FormField.Root key={key}>
          <FormField.Label htmlFor={`wallet-${key}-filter`}>{label}</FormField.Label>
          <FormField.Select
            id={`wallet-${key}-filter`}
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
