import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SearchInput } from './search-input';

describe('SearchInput', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('reports only the settled value after the debounce delay', () => {
    const onSearchChange = vi.fn();
    render(<SearchInput value="" onSearchChange={onSearchChange} debounceMs={250} />);
    const input = screen.getByLabelText('Search');

    fireEvent.change(input, { target: { value: 'ad' } });
    act(() => vi.advanceTimersByTime(100));
    fireEvent.change(input, { target: { value: 'adyen' } });
    act(() => vi.advanceTimersByTime(249));
    expect(onSearchChange).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(onSearchChange).toHaveBeenCalledExactlyOnceWith('adyen');
  });

  it('follows external value changes without reporting them back', () => {
    const onSearchChange = vi.fn();
    const { rerender } = render(<SearchInput value="adyen" onSearchChange={onSearchChange} />);
    rerender(<SearchInput value="" onSearchChange={onSearchChange} />);
    act(() => vi.runAllTimers());

    expect((screen.getByLabelText('Search') as HTMLInputElement).value).toBe('');
    expect(onSearchChange).not.toHaveBeenCalled();
  });
});
