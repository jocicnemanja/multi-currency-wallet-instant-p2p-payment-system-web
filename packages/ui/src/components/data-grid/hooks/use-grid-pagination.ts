import { useMemo } from 'react';
import type { DataGridPage } from '../types';

export interface GridPaginationState {
  readonly pageIndex: number;
  readonly pageSize: number;
  readonly totalItems: number;
  readonly totalPages: number;
  readonly startIndex: number;
  readonly endIndex: number;
  readonly hasPreviousPage: boolean;
  readonly hasNextPage: boolean;
}

export function useGridPagination<T>(
  data: DataGridPage<T> | undefined,
): GridPaginationState {
  return useMemo(() => {
    const pageIndex = Math.max(0, data?.number ?? 0);
    const pageSize = Math.max(1, data?.size ?? 10);
    const totalItems = Math.max(0, data?.totalElements ?? 0);
    const totalPages = Math.max(0, data?.totalPages ?? 0);

    const startIndex = totalItems === 0 ? 0 : pageIndex * pageSize + 1;
    const endIndex = totalItems === 0 ? 0 : Math.min((pageIndex + 1) * pageSize, totalItems);

    return {
      pageIndex,
      pageSize,
      totalItems,
      totalPages,
      startIndex,
      endIndex,
      hasPreviousPage: pageIndex > 0,
      hasNextPage: totalPages > 0 && pageIndex < totalPages - 1,
    };
  }, [data]);
}
