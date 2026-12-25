import type { BuildPageResponseInput, PageResponse, PageSort } from '@repo/types';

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
