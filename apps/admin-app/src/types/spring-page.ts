export interface SpringSort {
  empty: boolean;
  sorted: boolean;
  unsorted: boolean;
}

export interface SpringPageable {
  pageNumber: number;
  pageSize: number;
  offset: number;
  paged: boolean;
  unpaged: boolean;
  sort: SpringSort;
}

/**
 * Matches Spring Data's `org.springframework.data.domain.Page<T>` JSON serialization.
 */
export interface SpringPage<T> {
  content: T[];
  pageable: SpringPageable;
  totalElements: number;
  totalPages: number;
  last: boolean;
  first: boolean;
  size: number;
  number: number;
  numberOfElements: number;
  empty: boolean;
  sort: SpringSort;
}

export interface SpringPageRequest {
  page: number;
  size: number;
  sort?: string;
}

