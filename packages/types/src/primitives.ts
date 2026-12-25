export type CurrencyCode =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'RSD'
  | 'BRL'
  | 'JPY'
  | 'KRW'
  | 'CLP'
  | 'BHD'
  | 'KWD'
  | 'TND';

export type CurrencyExponent = 0 | 2 | 3;

export interface Money {
  readonly amountMinor: number;
  readonly currency: CurrencyCode;
}

export type IsoDateString = string;
export type IsoTimestampString = string;
