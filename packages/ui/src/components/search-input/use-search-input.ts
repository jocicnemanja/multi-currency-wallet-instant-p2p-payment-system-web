import { useEffect, useState } from 'react';
import { useDebouncedValue } from '../../hooks/use-debounced-value';

export interface UseSearchInputOptions {
  readonly value: string;
  readonly debounceMs?: number;
  readonly onSearchChange: (value: string) => void;
}

export function useSearchInput({ value, debounceMs = 250, onSearchChange }: UseSearchInputOptions) {
  const [prevValue, setPrevValue] = useState(value);
  const [draft, setDraft] = useState(value);

  if (prevValue !== value) {
    setPrevValue(value);
    setDraft(value);
  }

  const debouncedDraft = useDebouncedValue(draft, debounceMs);

  useEffect(() => {
    if (draft === debouncedDraft && debouncedDraft !== value) {
      onSearchChange(debouncedDraft);
    }
  }, [debouncedDraft, draft, onSearchChange, value]);

  return { draft, setDraft };
}
