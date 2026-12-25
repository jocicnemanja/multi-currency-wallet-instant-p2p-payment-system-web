import type { IsoDateString, IsoTimestampString } from '@repo/types';

export interface FormatLocalDateOptions {
  readonly locale?: string;
  readonly timeZone?: string;
}

export function formatLocalDate(
  isoDate: IsoDateString | IsoTimestampString,
  options?: FormatLocalDateOptions,
): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat(options?.locale ?? 'en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    timeZone: options?.timeZone ?? 'UTC',
  }).format(date);
}
