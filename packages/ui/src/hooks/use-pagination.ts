import { useMemo } from 'react';

export interface UsePaginationOptions {
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
}

export interface PaginationState {
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
  readonly hasPreviousPage: boolean;
  readonly hasNextPage: boolean;
  readonly startIndex: number;
  readonly endIndex: number;
}

export function usePagination({
  page,
  pageSize,
  totalCount,
}: UsePaginationOptions): PaginationState {
  return useMemo(() => {
    const safePageSize = Math.max(1, pageSize);
    const totalPages = Math.max(1, Math.ceil(totalCount / safePageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const startIndex = totalCount === 0 ? 0 : (safePage - 1) * safePageSize + 1;
    const endIndex = totalCount === 0 ? 0 : Math.min(safePage * safePageSize, totalCount);

    return {
      page: safePage,
      pageSize: safePageSize,
      totalPages,
      hasPreviousPage: safePage > 1,
      hasNextPage: safePage < totalPages,
      startIndex,
      endIndex,
    };
  }, [page, pageSize, totalCount]);
}
