import { useCallback, useMemo, useState } from 'react';

export interface UseRowSelectionOptions {
  readonly initialSelectedIds?: readonly string[];
  readonly onSelectionChange?: (selectedIds: readonly string[]) => void;
}

export interface RowSelectionState {
  readonly selectedIds: ReadonlySet<string>;
  readonly selectedCount: number;
  readonly hasSelection: boolean;
  isSelected(id: string): boolean;
  toggleRow(id: string): void;
  toggleAll(rowIds: readonly string[]): void;
  clearSelection(): void;
}

export function useRowSelection(options?: UseRowSelectionOptions): RowSelectionState {
  const onSelectionChange = options?.onSelectionChange;
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
    () => new Set(options?.initialSelectedIds ?? []),
  );

  const updateSelection = useCallback(
    (next: Set<string>) => {
      setSelectedIds(next);
      onSelectionChange?.(Array.from(next));
    },
    [onSelectionChange],
  );

  const toggleRow = useCallback(
    (id: string) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        onSelectionChange?.(Array.from(next));
        return next;
      });
    },
    [onSelectionChange],
  );

  const toggleAll = useCallback(
    (rowIds: readonly string[]) => {
      setSelectedIds((prev) => {
        const shouldClearAll = rowIds.length > 0 && rowIds.every((id) => prev.has(id));
        const next = shouldClearAll ? new Set<string>() : new Set<string>(rowIds);
        onSelectionChange?.(Array.from(next));
        return next;
      });
    },
    [onSelectionChange],
  );

  const clearSelection = useCallback(() => {
    updateSelection(new Set<string>());
  }, [updateSelection]);

  const isSelected = useCallback((id: string) => selectedIds.has(id), [selectedIds]);

  return useMemo(
    () => ({
      selectedIds,
      selectedCount: selectedIds.size,
      hasSelection: selectedIds.size > 0,
      isSelected,
      toggleRow,
      toggleAll,
      clearSelection,
    }),
    [clearSelection, isSelected, selectedIds, toggleAll, toggleRow],
  );
}
