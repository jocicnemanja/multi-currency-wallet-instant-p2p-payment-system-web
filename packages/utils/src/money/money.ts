import type { CurrencyCode, CurrencyExponent, Money } from '@repo/types';
import { AppError } from '../error/app-error';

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
} as const satisfies Readonly<Record<CurrencyCode, CurrencyExponent>>;

export const SUPPORTED_CURRENCIES: readonly CurrencyCode[] = Object.keys(
  CURRENCY_EXPONENTS,
) as CurrencyCode[];

const VALID_DECIMAL_PATTERN = /^(-)?(\d+)(?:\.(\d+))?$/;

export function isSupportedCurrency(code: string): code is CurrencyCode {
  return Object.prototype.hasOwnProperty.call(CURRENCY_EXPONENTS, code);
}

export function assertSupportedCurrency(code: string): CurrencyCode {
  if (isSupportedCurrency(code)) {
    return code;
  }
  throw new AppError(`Unsupported currency code: "${code}"`, {
    code: 'VALIDATION_ERROR',
    context: { currency: code },
  });
}

export function getCurrencyExponent(currency: string): CurrencyExponent {
  if (!isSupportedCurrency(currency)) {
    throw new RangeError(`Unsupported ISO 4217 currency code: "${currency}"`);
  }
  return CURRENCY_EXPONENTS[currency];
}

export function createMoney(amountMinor: number, currency: CurrencyCode): Money {
  getCurrencyExponent(currency);
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`Expected safe integer minor units, received: ${String(amountMinor)}`);
  }
  return { amountMinor: amountMinor === 0 ? 0 : amountMinor, currency };
}

export function fromMinor(amountMinor: number, currency: CurrencyCode): string {
  const exponent = getCurrencyExponent(currency);
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`Expected safe integer minor units, received: ${String(amountMinor)}`);
  }

  const isNegative = amountMinor < 0;
  const absDigits = String(Math.abs(amountMinor));

  if (exponent === 0) {
    return isNegative ? `-${absDigits}` : absDigits;
  }

  const padded = absDigits.padStart(exponent + 1, '0');
  const splitIndex = padded.length - exponent;
  return `${isNegative ? '-' : ''}${padded.slice(0, splitIndex)}.${padded.slice(splitIndex)}`;
}

export function toMinor(decimalInput: string, currency: CurrencyCode): number {
  const exponent = getCurrencyExponent(currency);
  const trimmed = decimalInput.trim();
  const match = VALID_DECIMAL_PATTERN.exec(trimmed);
  if (!match) {
    throw new RangeError(`Invalid monetary amount format: "${decimalInput}"`);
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

export function parseMajorToMinor(rawAmount: string, currency: CurrencyCode): Money {
  return createMoney(toMinor(rawAmount, currency), currency);
}

export function addMoney(left: Money, right: Money): Money {
  if (left.currency !== right.currency) {
    throw new RangeError(`Cannot add mixed currencies: ${left.currency} and ${right.currency}`);
  }
  return createMoney(left.amountMinor + right.amountMinor, left.currency);
}

export function subtractMoney(left: Money, right: Money): Money {
  if (left.currency !== right.currency) {
    throw new RangeError(
      `Cannot subtract mixed currencies: ${left.currency} and ${right.currency}`,
    );
  }
  return createMoney(left.amountMinor - right.amountMinor, left.currency);
}

export function formatMinorToMajorString(money: Money): string {
  return fromMinor(money.amountMinor, money.currency);
}

const CURRENCY_FORMATTER_CACHE = new Map<string, Intl.NumberFormat>();

function getCurrencyFormatter(locale: string, currency: CurrencyCode): Intl.NumberFormat {
  const key = `${locale}:${currency}`;
  const cached = CURRENCY_FORMATTER_CACHE.get(key);
  if (cached) {
    return cached;
  }
  const exponent = getCurrencyExponent(currency);
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: exponent,
    maximumFractionDigits: exponent,
  });
  CURRENCY_FORMATTER_CACHE.set(key, formatter);
  return formatter;
}

export function formatCurrency(money: Money, locale = 'en-US'): string {
  const decimalString = fromMinor(money.amountMinor, money.currency);
  return getCurrencyFormatter(locale, money.currency).format(Number(decimalString));
}
