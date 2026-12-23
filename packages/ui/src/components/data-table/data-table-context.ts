import { createContext, use } from 'react';

export type DataTableStatus = 'loading' | 'error' | 'empty' | 'ready';

export interface DataTableContextValue {
  readonly isLoading: boolean;
  readonly isFetching: boolean;
  readonly isError: boolean;
  readonly isEmpty: boolean;
  readonly status: DataTableStatus;
  readonly isManaged: boolean;
}

export const DataTableContext = createContext<DataTableContextValue>({
  isLoading: false,
  isFetching: false,
  isError: false,
  isEmpty: false,
  status: 'ready',
  isManaged: false,
});

export function useDataTableContext(): DataTableContextValue {
  return use(DataTableContext);
}
