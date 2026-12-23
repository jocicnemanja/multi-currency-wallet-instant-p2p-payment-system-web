import type { ReactElement } from 'react';
import { Button } from '@repo/ui';
import { AddEditTransactionModal } from './components/add-edit-transaction-modal';
import { TransactionDetailsDrawer } from './components/transaction-details-drawer';
import { TransactionSearch } from './components/transaction-search';
import { TransactionSummaryCards } from './components/transaction-summary-cards';
import { TransactionsFilter } from './components/transactions-filter';
import { TransactionsTable } from './components/transactions-table';
import { useTransactionActions } from './hooks/use-transaction-actions';
import { useTransactionFilters } from './hooks/use-transaction-filters';
import { useTransactions } from './hooks/use-transactions';
import type { Transaction } from './types/transaction.model';
import styles from './transactions-page.module.css';

const EMPTY_TRANSACTIONS: readonly Transaction[] = [];

export function TransactionsPage(): ReactElement {
  const {
    filters,
    hasActiveFilters,
    setSearch,
    setStatus,
    setDirection,
    setPage,
    setSort,
    resetFilters,
  } = useTransactionFilters();

  const query = useTransactions(filters);
  const actions = useTransactionActions(query.data?.collection);

  const selectionResetKey = `${filters.search}|${filters.status}|${filters.direction}|${filters.page}`;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Transactions</h1>
        <Button variant="primary" onPress={actions.openCreate}>
          Add transaction
        </Button>
      </header>

      {query.data ? (
        <TransactionSummaryCards
          summary={query.data.summary}
          pageTotals={query.data.pageTotals}
        />
      ) : null}

      <div className={styles.controls}>
        <TransactionSearch value={filters.search} onSearchChange={setSearch} />
        <TransactionsFilter
          filters={filters}
          hasActiveFilters={hasActiveFilters}
          onStatusChange={setStatus}
          onDirectionChange={setDirection}
          onResetFilters={resetFilters}
        />
      </div>

      <TransactionsTable
        transactions={query.data?.transactions ?? EMPTY_TRANSACTIONS}
        isLoading={query.isLoading}
        isFetching={query.isFetching}
        isError={query.isError}
        hasActiveFilters={hasActiveFilters}
        page={filters.page}
        pageSize={filters.pageSize}
        totalCount={query.data?.totalCount ?? 0}
        selectionResetKey={selectionResetKey}
        sortField={filters.sortField}
        sortDirection={filters.sortDirection}
        onSortChange={setSort}
        onPageChange={setPage}
        onResetFilters={resetFilters}
        onRetry={() => void query.refetch()}
        onInspectRow={actions.openDetails}
        onCreateClick={actions.openCreate}
      />

      <AddEditTransactionModal
        isOpen={actions.isCreateOpen}
        title="Add transaction"
        isSubmitting={actions.isCreating}
        onClose={actions.closeCreate}
        onSubmit={actions.submitCreate}
      />

      <AddEditTransactionModal
        isOpen={actions.isEditOpen}
        title="Edit transaction"
        defaultValues={actions.editDefaultValues}
        isSubmitting={actions.isUpdating}
        onClose={actions.closeEdit}
        onSubmit={actions.submitEdit}
      />

      <TransactionDetailsDrawer
        transaction={actions.activeTransaction}
        isOpen={actions.isDetailsOpen}
        onClose={actions.closeDetails}
        onEdit={actions.openEdit}
        onDelete={actions.deleteTransaction}
      />
    </div>
  );
}
