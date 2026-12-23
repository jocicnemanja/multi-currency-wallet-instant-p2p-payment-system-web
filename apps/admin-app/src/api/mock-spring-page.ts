import type { SpringPage, SpringSort } from '../types/spring-page';

export interface BuildSpringPageInput<T> {
  items: readonly T[];
  page: number;
  size: number;
  sorted: boolean;
}

/**
 * Pure builder that slices a full dataset into an authentic Spring Boot `Page<T>` JSON payload.
 */
export function buildSpringPage<T>({
  items,
  page,
  size,
  sorted,
}: BuildSpringPageInput<T>): SpringPage<T> {
  const safeSize = Math.max(1, Math.floor(size));
  const totalElements = items.length;
  const totalPages = totalElements === 0 ? 0 : Math.ceil(totalElements / safeSize);
  const safePage = Math.max(0, Math.floor(page));
  const offset = safePage * safeSize;
  const content = items.slice(offset, offset + safeSize);

  const sort: SpringSort = {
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

