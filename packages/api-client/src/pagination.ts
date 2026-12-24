export interface PageSort {
  empty: boolean;
  sorted: boolean;
  unsorted: boolean;
}

export interface Pageable {
  pageNumber: number;
  pageSize: number;
  offset: number;
  paged: boolean;
  unpaged: boolean;
  sort: PageSort;
}

/**
 * Standard paginated API response envelope (compatible with Spring Data `Page<T>` JSON).
 */
export interface PageResponse<T> {
  content: T[];
  pageable: Pageable;
  totalElements: number;
  totalPages: number;
  last: boolean;
  first: boolean;
  size: number;
  number: number;
  numberOfElements: number;
  empty: boolean;
  sort: PageSort;
}

export interface PageRequest {
  page: number;
  size: number;
  sort?: string;
}
