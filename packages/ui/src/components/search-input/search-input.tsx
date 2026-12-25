import { useId, type ReactElement } from 'react';
import { FormField } from '../form-field/form-field';
import { useSearchInput } from './use-search-input';

export interface SearchInputProps {
  readonly id?: string;
  readonly label?: string;
  readonly value: string;
  readonly placeholder?: string;
  readonly debounceMs?: number;
  readonly onSearchChange: (nextValue: string) => void;
}

export function SearchInput({
  id,
  label = 'Search',
  value,
  placeholder,
  debounceMs = 250,
  onSearchChange,
}: SearchInputProps): ReactElement {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const { draft, setDraft } = useSearchInput({ value, debounceMs, onSearchChange });

  return (
    <FormField.Root>
      <FormField.Label htmlFor={inputId}>{label}</FormField.Label>
      <FormField.Input
        id={inputId}
        type="search"
        placeholder={placeholder}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
    </FormField.Root>
  );
}
