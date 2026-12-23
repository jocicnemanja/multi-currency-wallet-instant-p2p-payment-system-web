/**
 * Centralized ISO 4217 minor-unit exponent table.
 * All money amounts are stored and calculated strictly as integer minor units.
 */
export const CURRENCY_EXPONENTS = {
  USD: 2,
  EUR: 2,
  GBP: 2,
  RSD: 2,
  BRL: 2,
  JPY: 0,
  KRW: 0,
  CLP: 0,
  BHD: 3,
  KWD: 3,
  TND: 3,
} as const;

export type CurrencyCode = keyof typeof CURRENCY_EXPONENTS;

export const SUPPORTED_CURRENCIES: readonly CurrencyCode[] = Object.keys(
  CURRENCY_EXPONENTS,
) as CurrencyCode[];

export interface Money {
  readonly amountMinor: number;
  readonly currency: CurrencyCode;
}

export function isSupportedCurrency(code: string): code is CurrencyCode {
  return Object.prototype.hasOwnProperty.call(CURRENCY_EXPONENTS, code);
}

export function getCurrencyExponent(currency: string): number {
  if (!isSupportedCurrency(currency)) {
    throw new RangeError(`Unsupported ISO 4217 currency code: "${currency}"`);
  }
  return CURRENCY_EXPONENTS[currency];
}

export function createMoney(amountMinor: number, currency: CurrencyCode): Money {
  getCurrencyExponent(currency);
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`Money amountMinor must be a safe integer, received: ${String(amountMinor)}`);
  }
  return { amountMinor, currency };
}

export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new RangeError(`Cannot add mixed currencies: ${a.currency} and ${b.currency}`);
  }
  return createMoney(a.amountMinor + b.amountMinor, a.currency);
}

export function subtractMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new RangeError(`Cannot subtract mixed currencies: ${a.currency} and ${b.currency}`);
  }
  return createMoney(a.amountMinor - b.amountMinor, a.currency);
}

/**
 * Exact decimal string representation from integer minor units without floating-point division.
 */
export function fromMinor(amountMinor: number, currency: CurrencyCode): string {
  const exponent = getCurrencyExponent(currency);
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`amountMinor must be a safe integer, received: ${String(amountMinor)}`);
  }

  const isNegative = amountMinor < 0;
  const absDigits = String(Math.abs(amountMinor));

  if (exponent === 0) {
    return isNegative ? `-${absDigits}` : absDigits;
  }

  const padded = absDigits.padStart(exponent + 1, '0');
  const splitIndex = padded.length - exponent;
  const integerPart = padded.slice(0, splitIndex);
  const fractionalPart = padded.slice(splitIndex);

  return `${isNegative ? '-' : ''}${integerPart}.${fractionalPart}`;
}

/**
 * Strict boundary parser: converts a decimal string to integer minor units.
 * Rejects floats with more decimals than the currency's ISO 4217 exponent.
 */
export function toMinor(decimalInput: string, currency: CurrencyCode): number {
  const exponent = getCurrencyExponent(currency);
  const trimmed = decimalInput.trim();
  const match = /^(-)?(\d+)(?:\.(\d+))?$/.exec(trimmed);
  if (!match) {
    throw new RangeError(`Invalid monetary decimal string: "${decimalInput}"`);
  }

  const sign = match[1] ? -1 : 1;
  const integerPart = match[2] ?? '0';
  const fractionalPart = match[3] ?? '';

  if (fractionalPart.length > exponent) {
    throw new RangeError(
      `Too many decimal places for ${currency} (max ${exponent}): "${decimalInput}"`,
    );
  }

  const scaledDigits = `${integerPart}${fractionalPart.padEnd(exponent, '0')}`;
  const value = sign * Number(scaledDigits);
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`Monetary amount exceeds safe integer range: "${decimalInput}"`);
  }
  return value === 0 ? 0 : value;
}

/**
 * Presentation-only locale formatter (final step; never parse this output back).
 */
export function formatMoney(money: Money, locale = 'en-US'): string {
  const exponent = getCurrencyExponent(money.currency);
  const decimalString = fromMinor(money.amountMinor, money.currency);
  const numericForDisplay = Number(decimalString);

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: money.currency,
    minimumFractionDigits: exponent,
    maximumFractionDigits: exponent,
  }).format(numericForDisplay);
}
