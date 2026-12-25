export interface PageSort {
  readonly empty: boolean;
  readonly sorted: boolean;
  readonly unsorted: boolean;
}

export interface Pageable {
  readonly pageNumber: number;
  readonly pageSize: number;
  readonly offset: number;
  readonly paged: boolean;
  readonly unpaged: boolean;
  readonly sort: PageSort;
}

export interface PageResponse<T> {
  readonly content: readonly T[];
  readonly pageable: Pageable;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly last: boolean;
  readonly first: boolean;
  readonly size: number;
  readonly number: number;
  readonly numberOfElements: number;
  readonly empty: boolean;
  readonly sort: PageSort;
}

export interface PageRequest {
  readonly page: number;
  readonly size: number;
  readonly sort?: string;
}

export interface BuildPageResponseInput<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly sorted: boolean;
}

export type SortDirection = 'asc' | 'desc';

export interface SortState<TSortKey extends string = string> {
  readonly field: TSortKey;
  readonly direction: SortDirection;
}

export type FilterValues = Readonly<Record<string, string>>;

export interface TableQueryParams<
  TFilters extends FilterValues = FilterValues,
  TSortKey extends string = string,
> {
  readonly page: number;
  readonly size: number;
  readonly sort: SortState<TSortKey> | null;
  readonly search: string;
  readonly filters: TFilters;
}

export interface TableParamsDefaults<
  TFilters extends FilterValues,
  TSortKey extends string = string,
> {
  readonly page: number;
  readonly size: number;
  readonly allowedPageSizes: readonly number[];
  readonly sort: SortState<TSortKey> | null;
  readonly filters: TFilters;
}
