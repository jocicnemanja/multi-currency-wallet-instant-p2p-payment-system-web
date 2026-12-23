import { describe, expect, it } from 'vitest';
import { formatLocalDate } from './date';

describe('formatLocalDate', () => {
  it('formats ISO timestamps deterministically in explicit timezone', () => {
    const formatted = formatLocalDate('2026-01-15T00:30:00Z', {
      locale: 'en-US',
      timeZone: 'UTC',
    });
    expect(formatted).toBe('Jan 15, 2026');
  });

  it('returns an em dash for invalid date input', () => {
    expect(formatLocalDate('not-a-date')).toBe('—');
  });
});
