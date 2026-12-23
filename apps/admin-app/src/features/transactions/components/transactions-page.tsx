import { Button } from '@repo/ui';
import { useMemo } from 'react';

import { DataGrid } from '../../../components/data-grid/data-grid';
import { formatMoney } from '../../../domain/money';
import { useTransactionsQuery } from '../api/transaction-queries';
import { summarizeTransactionsByCurrency } from '../domain/transaction-rules';
import { useTransactionTableParams } from '../hooks/use-transaction-table-params';
import { TRANSACTION_COLUMNS } from './transaction-columns';
import { TransactionFiltersBar } from './transaction-filters-bar';
import styles from './transactions-page.module.css';

export function TransactionsPage() {
  const {
    params,
    setPage,
    setSize,
    toggleSort,
    setSearch,
    setFilter,
    resetAll,
    hasActiveFilters,
    queryString,
  } = useTransactionTableParams();

  const transactionsQuery = useTransactionsQuery(params);

  const transactions = transactionsQuery.data?.content;
  const currencySummaries = useMemo(
    () => summarizeTransactionsByCurrency(transactions ?? []),
    [transactions],
  );

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>
            TanStack Query v5 · React Aria Table · Spring Page&lt;Transaction&gt; · ISO 4217
          </p>
          <h1 className={styles.title}>Transactions</h1>
          <p className={styles.subtitle}>
            URL-synchronized financial ledger built with React Aria compound table primitives and
            per-currency minor-unit totals.
          </p>
        </div>

        <div className={styles.urlPreview} aria-label="Current URL query parameters">
          <span className={styles.urlPreviewLabel}>URL state</span>
          <code className={styles.urlPreviewCode}>
            {queryString ? `?${queryString}` : '(defaults)'}
          </code>
        </div>
      </header>

      {currencySummaries.length > 0 ? (
        <section className={styles.summaryGrid} aria-label="Page totals by currency">
          {currencySummaries.map((item) => (
            <div key={item.currency} className={styles.summaryCard}>
              <div className={styles.summaryCardHeader}>
                <span className={styles.summaryCurrency}>{item.currency}</span>
                <span className={styles.summaryHint}>Current page</span>
              </div>
              <div className={styles.summaryMetrics}>
                <div>
                  <span className={styles.metricLabel}>Inflow</span>
                  <span className={styles.amountCredit}>{formatMoney(item.inflow)}</span>
                </div>
                <div>
                  <span className={styles.metricLabel}>Outflow</span>
                  <span className={styles.amountDebit}>{formatMoney(item.outflow)}</span>
                </div>
                <div>
                  <span className={styles.metricLabel}>Net</span>
                  <span className={styles.metricNet}>{formatMoney(item.net)}</span>
                </div>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <TransactionFiltersBar
        search={params.search}
        filters={params.filters}
        hasActiveFilters={hasActiveFilters}
        onSearchChange={setSearch}
        onStatusChange={(status) => setFilter('status', status)}
        onDirectionChange={(direction) => setFilter('direction', direction)}
        onCategoryChange={(category) => setFilter('category', category)}
        onCurrencyChange={(currency) => setFilter('currency', currency)}
        onReset={resetAll}
      />

      <DataGrid
        aria-label="Transactions ledger"
        pageData={transactionsQuery.data}
        columns={TRANSACTION_COLUMNS}
        getRowId={(transaction) => transaction.id}
        pageSize={params.size}
        onPageChange={setPage}
        onPageSizeChange={setSize}
        sort={params.sort}
        onSortChange={toggleSort}
        isLoading={transactionsQuery.isLoading}
        isFetching={transactionsQuery.isFetching}
        isError={transactionsQuery.isError}
        error={{
          title: 'Failed to load transactions',
          description: transactionsQuery.error?.message,
          onRetry: () => {
            void transactionsQuery.refetch();
          },
        }}
        empty={{
          title: 'No matching transactions',
          description: 'Try adjusting or resetting your search and filters.',
          action: hasActiveFilters ? (
            <Button variant="secondary" onPress={resetAll}>
              Reset filters
            </Button>
          ) : undefined,
        }}
      />
    </main>
  );
}
