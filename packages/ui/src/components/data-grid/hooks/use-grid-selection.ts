import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Key, Selection } from 'react-aria-components';
import type { DataGridSelectionConfig, DataGridSelectionContext } from '../types';

export interface UseGridSelectionResult {
  readonly isEnabled: boolean;
  readonly selectedKeys: Selection | undefined;
  readonly disabledKeys: ReadonlySet<string> | undefined;
  readonly context: DataGridSelectionContext;
  readonly onSelectionChange: (selection: Selection) => void;
}

const EMPTY_SET: ReadonlySet<string> = new Set();

export function useGridSelection<T>(
  rows: readonly T[],
  getRowId: (row: T) => string,
  pageIndex: number,
  pageSize: number,
  config: DataGridSelectionConfig<T> | undefined,
): UseGridSelectionResult {
  const [internalSelectedIds, setInternalSelectedIds] = useState<ReadonlySet<string>>(EMPTY_SET);
  const isControlled = config?.selectedIds !== undefined;
  const effectiveSelectedIds = isControlled ? config.selectedIds! : internalSelectedIds;

  const isRowDisabled = config?.isRowDisabled;

  const { selectableIds, disabledKeys } = useMemo(() => {
    const selectable: string[] = [];
    const disabled = new Set<string>();
    for (const row of rows) {
      const id = getRowId(row);
      if (isRowDisabled?.(row)) {
        disabled.add(id);
      } else {
        selectable.push(id);
      }
    }
    return { selectableIds: selectable, disabledKeys: disabled };
  }, [rows, getRowId, isRowDisabled]);

  const resetToken = `${pageIndex}|${pageSize}|${config?.resetKey ?? ''}`;
  const prevResetTokenRef = useRef(resetToken);

  const onChangeRef = useRef(config?.onChange);
  onChangeRef.current = config?.onChange;

  useEffect(() => {
    if (prevResetTokenRef.current !== resetToken) {
      prevResetTokenRef.current = resetToken;
      if (!isControlled) {
        setInternalSelectedIds(EMPTY_SET);
      }
      onChangeRef.current?.(EMPTY_SET);
    }
  }, [resetToken, isControlled]);

  const commitSelection = useCallback(
    (next: ReadonlySet<string>) => {
      if (!isControlled) {
        setInternalSelectedIds(next);
      }
      config?.onChange?.(next);
    },
    [isControlled, config],
  );

  const onSelectionChange = useCallback(
    (ariaSelection: Selection) => {
      if (ariaSelection === 'all') {
        commitSelection(new Set(selectableIds));
        return;
      }
      const next = new Set<string>();
      for (const key of ariaSelection as Set<Key>) {
        const id = String(key);
        if (!disabledKeys.has(id)) {
          next.add(id);
        }
      }
      commitSelection(next);
    },
    [commitSelection, selectableIds, disabledKeys],
  );

  const clearSelection = useCallback(() => {
    commitSelection(EMPTY_SET);
  }, [commitSelection]);

  const selectedIdsOnPage = useMemo(
    () => selectableIds.filter((id) => effectiveSelectedIds.has(id)),
    [selectableIds, effectiveSelectedIds],
  );

  const isAllSelected =
    selectableIds.length > 0 && selectedIdsOnPage.length === selectableIds.length;

  const selectedKeys: Selection | undefined = useMemo(() => {
    if (!config) {
      return undefined;
    }
    return new Set<Key>(selectedIdsOnPage);
  }, [config, selectedIdsOnPage]);

  const context: DataGridSelectionContext = useMemo(
    () => ({
      selectedIds: selectedIdsOnPage,
      selectedCount: selectedIdsOnPage.length,
      isAllSelected,
      clearSelection,
    }),
    [selectedIdsOnPage, isAllSelected, clearSelection],
  );

  return {
    isEnabled: config !== undefined,
    selectedKeys,
    disabledKeys: config && disabledKeys.size > 0 ? disabledKeys : undefined,
    context,
    onSelectionChange,
  };
}
