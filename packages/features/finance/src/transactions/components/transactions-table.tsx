import { useState, type ReactElement } from 'react';
import {
  Button,
  Checkbox,
  DataTable,
  usePagination,
  useRowSelection,
  type DataTableSortDescriptor,
  type SortDirection,
} from '@repo/ui';
import type { TransactionSortField } from '../types/transaction.filters';
import type { Transaction } from '../types/transaction.model';
import { TransactionRow } from './transaction-row';

export interface TransactionsTableProps {
  readonly transactions: readonly Transaction[];
  readonly isLoading: boolean;
  readonly isFetching: boolean;
  readonly isError: boolean;
  readonly hasActiveFilters: boolean;
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
  readonly selectionResetKey: string;
  readonly sortField: TransactionSortField;
  readonly sortDirection: SortDirection;
  readonly onSortChange: (field: TransactionSortField, direction: SortDirection) => void;
  readonly onPageChange: (nextPage: number) => void;
  readonly onResetFilters: () => void;
  readonly onRetry: () => void;
  readonly onInspectRow: (id: string) => void;
  readonly onCreateClick: () => void;
}

const VALID_SORT_FIELDS: ReadonlySet<string> = new Set<TransactionSortField>([
  'description',
  'status',
  'occurredAt',
  'amountMinor',
]);

export function TransactionsTable({
  transactions,
  isLoading,
  isFetching,
  isError,
  hasActiveFilters,
  page,
  pageSize,
  totalCount,
  selectionResetKey,
  sortField,
  sortDirection,
  onSortChange,
  onPageChange,
  onResetFilters,
  onRetry,
  onInspectRow,
  onCreateClick,
}: TransactionsTableProps): ReactElement {
  const selection = useRowSelection();
  const [prevResetKey, setPrevResetKey] = useState(selectionResetKey);
  if (prevResetKey !== selectionResetKey) {
    setPrevResetKey(selectionResetKey);
    if (selection.hasSelection) {
      selection.clearSelection();
    }
  }

  const pagination = usePagination({
    page,
    pageSize,
    totalCount,
  });

  const rowIds = transactions.map((item) => item.id);
  const isAllSelected = rowIds.length > 0 && rowIds.every((id) => selection.isSelected(id));

  const sortDescriptor: DataTableSortDescriptor = {
    column: sortField,
    direction: sortDirection === 'asc' ? 'ascending' : 'descending',
  };

  const handleSortChange = (descriptor: DataTableSortDescriptor) => {
    const column = String(descriptor.column);
    if (!VALID_SORT_FIELDS.has(column)) {
      return;
    }
    const nextDirection: SortDirection = descriptor.direction === 'descending' ? 'desc' : 'asc';
    onSortChange(column as TransactionSortField, nextDirection);
  };

  return (
    <DataTable.Root
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError}
      isEmpty={transactions.length === 0}
    >
      <DataTable.LoadingState rows={Math.min(pageSize, 6)} columns={8} />
      <DataTable.ErrorState
        title="Could not load transactions"
        description="Check your connection or try again."
        onRetry={onRetry}
      />
      <DataTable.EmptyState
        title={hasActiveFilters ? 'No matching transactions' : 'No transactions yet'}
        description={
          hasActiveFilters
            ? 'Try adjusting or clearing your search and filters.'
            : 'Record your first transaction to get started.'
        }
        action={
          hasActiveFilters ? (
            <Button variant="secondary" onPress={onResetFilters}>
              Reset filters
            </Button>
          ) : (
            <Button variant="primary" onPress={onCreateClick}>
              Add transaction
            </Button>
          )
        }
      />
      <DataTable.BulkActionBar
        selectedCount={selection.selectedCount}
        onClearSelection={selection.clearSelection}
      >
        <Button variant="secondary" onPress={selection.clearSelection}>
          Export selected
        </Button>
      </DataTable.BulkActionBar>

      <DataTable.Table
        aria-label="Transactions"
        sortDescriptor={sortDescriptor}
        onSortChange={handleSortChange}
      >
        <DataTable.Header>
          <DataTable.Column id="select">
            <Checkbox
              aria-label="Select all transactions on this page"
              isSelected={isAllSelected}
              onChange={() => selection.toggleAll(rowIds)}
            />
          </DataTable.Column>
          <DataTable.Column id="reference" isRowHeader>
            Reference
          </DataTable.Column>
          <DataTable.Column id="description" allowsSorting>
            Description
          </DataTable.Column>
          <DataTable.Column id="counterparty">Counterparty</DataTable.Column>
          <DataTable.Column id="status" allowsSorting>
            Status
          </DataTable.Column>
          <DataTable.Column id="occurredAt" allowsSorting>
            Date
          </DataTable.Column>
          <DataTable.Column id="amountMinor" allowsSorting align="right">
            Amount
          </DataTable.Column>
          <DataTable.Column id="actions" align="right">
            Actions
          </DataTable.Column>
        </DataTable.Header>
        <DataTable.Body>
          {transactions.map((transaction) => (
            <TransactionRow
              key={transaction.id}
              transaction={transaction}
              isSelected={selection.isSelected(transaction.id)}
              onToggleSelect={selection.toggleRow}
              onInspect={onInspectRow}
            />
          ))}
        </DataTable.Body>
      </DataTable.Table>

      <DataTable.Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        totalCount={totalCount}
        startIndex={pagination.startIndex}
        endIndex={pagination.endIndex}
        hasPreviousPage={pagination.hasPreviousPage}
        hasNextPage={pagination.hasNextPage}
        onPageChange={onPageChange}
      />
    </DataTable.Root>
  );
}
