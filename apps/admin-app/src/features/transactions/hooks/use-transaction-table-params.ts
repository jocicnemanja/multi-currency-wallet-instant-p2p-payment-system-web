import { useTableParams } from '../../../hooks/use-table-params';
import type { TransactionFilters } from '../types/transaction';

const DEFAULT_TRANSACTION_FILTERS: TransactionFilters = {
  status: '',
  direction: '',
  category: '',
  currency: '',
};

const DEFAULT_TRANSACTION_SORT = {
  field: 'occurredAt',
  direction: 'desc',
} as const;

export function useTransactionTableParams() {
  return useTableParams<TransactionFilters>({
    defaultPage: 0,
    defaultSize: 10,
    defaultSort: DEFAULT_TRANSACTION_SORT,
    defaultFilters: DEFAULT_TRANSACTION_FILTERS,
  });
}
