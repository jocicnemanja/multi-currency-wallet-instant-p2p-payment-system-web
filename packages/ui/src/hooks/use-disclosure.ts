import { useCallback, useState } from 'react';

export interface DisclosureState {
  readonly isOpen: boolean;
  open(): void;
  close(): void;
  toggle(): void;
}

export function useDisclosure(initialIsOpen = false): DisclosureState {
  const [isOpen, setIsOpen] = useState(initialIsOpen);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);

  return { isOpen, open, close, toggle };
}
