import { useEffect, useRef, useState, type ReactElement } from 'react';
import { FormField } from '@repo/ui';

export interface TransactionSearchProps {
  readonly value: string;
  readonly onSearchChange: (nextSearch: string) => void;
}

export function TransactionSearch({
  value,
  onSearchChange,
}: TransactionSearchProps): ReactElement {
  const [prevValue, setPrevValue] = useState(value);
  const [draft, setDraft] = useState(value);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (prevValue !== value) {
    setPrevValue(value);
    setDraft(value);
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleChange = (nextValue: string) => {
    setDraft(nextValue);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      onSearchChange(nextValue);
    }, 300);
  };

  return (
    <FormField.Root>
      <FormField.Label htmlFor="transaction-search">Search</FormField.Label>
      <FormField.Input
        id="transaction-search"
        type="search"
        placeholder="Description, reference, or counterparty..."
        value={draft}
        onChange={(event) => handleChange(event.target.value)}
      />
    </FormField.Root>
  );
}
