import { useEffect, useState } from 'react';

import type { CurrencyCode } from '../../../domain/money';
import {
  getTransactionCategoryLabel,
  getTransactionDirectionLabel,
  getTransactionStatusLabel,
  TRANSACTION_CATEGORIES,
  TRANSACTION_CURRENCIES,
  TRANSACTION_DIRECTIONS,
  TRANSACTION_STATUSES,
} from '../domain/transaction-rules';
import type {
  TransactionCategory,
  TransactionDirection,
  TransactionFilters,
  TransactionStatus,
} from '../types/transaction';
import styles from './transactions-page.module.css';

export interface TransactionFiltersBarProps {
  search: string;
  filters: TransactionFilters;
  hasActiveFilters: boolean;
  onSearchChange: (value: string) => void;
  onStatusChange: (status: TransactionStatus | '') => void;
  onDirectionChange: (direction: TransactionDirection | '') => void;
  onCategoryChange: (category: TransactionCategory | '') => void;
  onCurrencyChange: (currency: CurrencyCode | '') => void;
  onReset: () => void;
}

export function TransactionFiltersBar({
  search,
  filters,
  hasActiveFilters,
  onSearchChange,
  onStatusChange,
  onDirectionChange,
  onCategoryChange,
  onCurrencyChange,
  onReset,
}: TransactionFiltersBarProps) {
  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    if (searchInput === search) {
      return;
    }
    const timer = setTimeout(() => {
      onSearchChange(searchInput);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput, search, onSearchChange]);

  return (
    <div className={styles.toolbar} role="search" aria-label="Filter transactions">
      <div className={styles.searchGroup}>
        <label htmlFor="tx-search-input" className={styles.filterLabel}>
          Search
        </label>
        <input
          id="tx-search-input"
          type="search"
          className={styles.searchInput}
          placeholder="Reference, counterparty, description..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
      </div>

      <div className={styles.filterGroup}>
        <label htmlFor="tx-status-filter" className={styles.filterLabel}>
          Status
        </label>
        <select
          id="tx-status-filter"
          className={styles.filterSelect}
          value={filters.status}
          onChange={(event) => onStatusChange(event.target.value as TransactionStatus | '')}
        >
          <option value="">All statuses</option>
          {TRANSACTION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {getTransactionStatusLabel(status)}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.filterGroup}>
        <label htmlFor="tx-direction-filter" className={styles.filterLabel}>
          Direction
        </label>
        <select
          id="tx-direction-filter"
          className={styles.filterSelect}
          value={filters.direction}
          onChange={(event) => onDirectionChange(event.target.value as TransactionDirection | '')}
        >
          <option value="">All directions</option>
          {TRANSACTION_DIRECTIONS.map((direction) => (
            <option key={direction} value={direction}>
              {getTransactionDirectionLabel(direction)}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.filterGroup}>
        <label htmlFor="tx-category-filter" className={styles.filterLabel}>
          Category
        </label>
        <select
          id="tx-category-filter"
          className={styles.filterSelect}
          value={filters.category}
          onChange={(event) => onCategoryChange(event.target.value as TransactionCategory | '')}
        >
          <option value="">All categories</option>
          {TRANSACTION_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {getTransactionCategoryLabel(category)}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.filterGroup}>
        <label htmlFor="tx-currency-filter" className={styles.filterLabel}>
          Currency
        </label>
        <select
          id="tx-currency-filter"
          className={styles.filterSelect}
          value={filters.currency}
          onChange={(event) => onCurrencyChange(event.target.value as CurrencyCode | '')}
        >
          <option value="">All currencies</option>
          {TRANSACTION_CURRENCIES.map((currency) => (
            <option key={currency} value={currency}>
              {currency}
            </option>
          ))}
        </select>
      </div>

      {hasActiveFilters ? (
        <button type="button" className={styles.resetButton} onClick={onReset}>
          Reset filters
        </button>
      ) : null}
    </div>
  );
}
