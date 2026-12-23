import { useCallback, useState } from 'react';

export type SortDirection = 'asc' | 'desc';

export interface SortState<Field extends string = string> {
  readonly field: Field;
  readonly direction: SortDirection;
}

export interface UseSortingResult<Field extends string> {
  readonly sort: SortState<Field>;
  toggleSort(field: Field): void;
}

export function useSorting<Field extends string>(
  initial: SortState<Field>,
  onSortChange?: (next: SortState<Field>) => void,
): UseSortingResult<Field> {
  const [sort, setSort] = useState<SortState<Field>>(initial);

  const toggleSort = useCallback(
    (field: Field) => {
      setSort((prev) => {
        const nextDirection: SortDirection =
          prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc';
        const next: SortState<Field> = { field, direction: nextDirection };
        onSortChange?.(next);
        return next;
      });
    },
    [onSortChange],
  );

  return { sort, toggleSort };
}
