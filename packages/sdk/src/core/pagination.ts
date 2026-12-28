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

export function parseSortParam<TSortKey extends string = string>(
  raw: string | null,
): SortState<TSortKey> | null {
  if (!raw) {
    return null;
  }
  const [field, dir] = raw.split(',');
  const trimmedField = field?.trim();
  if (!trimmedField) {
    return null;
  }
  const direction: SortDirection = dir === 'desc' ? 'desc' : 'asc';
  return { field: trimmedField as TSortKey, direction };
}

export function formatSortParam(sort: SortState | null): string | undefined {
  if (!sort) {
    return undefined;
  }
  return `${sort.field},${sort.direction}`;
}

export function mapPageResponse<TDto, TModel>(
  page: PageResponse<TDto>,
  mapItem: (dto: TDto) => TModel,
): PageResponse<TModel> {
  return {
    ...page,
    content: page.content.map(mapItem),
  };
}

export function buildPageResponse<T>({
  items,
  page,
  size,
  sorted,
}: BuildPageResponseInput<T>): PageResponse<T> {
  const safeSize = Math.max(1, Math.floor(size));
  const totalElements = items.length;
  const totalPages = totalElements === 0 ? 0 : Math.ceil(totalElements / safeSize);
  const safePage = Math.max(0, Math.floor(page));
  const offset = safePage * safeSize;
  const content = items.slice(offset, offset + safeSize);

  const sort: PageSort = {
    empty: !sorted,
    sorted,
    unsorted: !sorted,
  };

  return {
    content,
    pageable: {
      pageNumber: safePage,
      pageSize: safeSize,
      offset,
      paged: true,
      unpaged: false,
      sort,
    },
    totalElements,
    totalPages,
    last: totalPages === 0 ? true : safePage >= totalPages - 1,
    first: safePage === 0,
    size: safeSize,
    number: safePage,
    numberOfElements: content.length,
    empty: content.length === 0,
    sort,
  };
}
