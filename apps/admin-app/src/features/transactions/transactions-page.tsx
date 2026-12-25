import { useMemo, type ReactElement } from 'react';
import { Button, ConfirmDialog, DataGrid, PageHeader } from '@repo/ui';
import { createTransactionColumns } from './components/transaction-columns';
import { TransactionDetailsDrawer } from './components/transaction-details-drawer';
import { TransactionFilters } from './components/transaction-filters';
import { TransactionFormModal } from './components/transaction-form-modal';
import { TransactionSummary } from './components/transaction-summary';
import { useTransactionsPage } from './hooks/use-transactions-page';
import styles from './transactions-page.module.css';
import type { TransactionFormatOptions } from './types/transaction.types';

export function TransactionsPage(formatOptions: TransactionFormatOptions): ReactElement {
  const { summaries, filters, grid, details, deleteConfirm, editor } =
    useTransactionsPage(formatOptions);
  const { pendingStatusId, onInspect, onAdvanceStatus } = grid;
  const columns = useMemo(
    () => createTransactionColumns({ pendingStatusId, onInspect, onAdvanceStatus }),
    [pendingStatusId, onInspect, onAdvanceStatus],
  );

  return (
    <div className={styles.page}>
      <PageHeader
        title="Transactions"
        actions={
          <Button variant="primary" onPress={editor.openCreate}>
            Add transaction
          </Button>
        }
      />

      <TransactionSummary summaries={summaries} />
      <TransactionFilters {...filters} />

      <DataGrid
        aria-label="Transactions"
        data={grid.data}
        columns={columns}
        getRowId={(row) => row.id}
        pagination={{ onPageChange: grid.onPageChange, onPageSizeChange: grid.onPageSizeChange }}
        sorting={{ value: grid.sort, onSort: grid.onSort }}
        selection={{
          mode: 'multiple',
          resetKey: grid.selectionResetKey,
          selectAllLabel: 'Select all transactions on this page',
          getRowLabel: (row) => `Select ${row.referenceCode}`,
          renderBulkActions: ({ selectedIds, selectedCount, clearSelection }) => (
            <Button
              variant="secondary"
              onPress={() => {
                grid.onExportSelected(selectedIds);
                clearSelection();
              }}
            >
              Export CSV ({selectedCount})
            </Button>
          ),
        }}
        isLoading={grid.isLoading}
        isFetching={grid.isFetching}
        isError={grid.isError}
        errorState={{
          title: 'Could not load transactions',
          description: grid.errorMessage,
          onRetry: grid.onRetry,
        }}
        emptyState={
          filters.hasActiveFilters
            ? {
                title: 'No matching transactions',
                description: 'Try adjusting or resetting your search and filters.',
              }
            : {
                title: 'No transactions yet',
                description: 'Add your first transaction to get started.',
              }
        }
      />

      <TransactionDetailsDrawer {...details} />

      <TransactionFormModal
        isOpen={editor.isOpen}
        title={editor.title}
        options={editor.options}
        register={editor.register}
        errors={editor.errors}
        isSubmitting={editor.isSubmitting}
        onSubmit={editor.submit}
        onClose={editor.requestClose}
      />

      <ConfirmDialog
        {...editor.discardConfirm}
        title="Discard changes?"
        description="Your unsaved changes will be lost."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        variant="danger"
      />

      <ConfirmDialog
        {...deleteConfirm}
        title="Delete transaction?"
        description="This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
      />
    </div>
  );
}
