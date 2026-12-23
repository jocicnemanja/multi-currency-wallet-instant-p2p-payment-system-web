export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'BRL' | 'KWD';

export interface Money {
  readonly amountMinor: number;
  readonly currency: CurrencyCode;
}

export const CURRENCY_EXPONENTS: Readonly<Record<CurrencyCode, 0 | 2 | 3>> = {
  USD: 2,
  EUR: 2,
  GBP: 2,
  BRL: 2,
  JPY: 0,
  KWD: 3,
};

const VALID_DECIMAL_PATTERN = /^(-?)(\d+)(?:\.(\d+))?$/;

export function createMoney(amountMinor: number, currency: CurrencyCode): Money {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`Expected safe integer minor units, received: ${amountMinor}`);
  }
  return { amountMinor, currency };
}

/**
 * String-safe major-unit to integer minor-unit parser.
 * Avoids floating-point multiplication drift (e.g., 19.99 * 100 === 1998.9999999999998).
 */
export function parseMajorToMinor(rawAmount: string, currency: CurrencyCode): Money {
  const trimmed = rawAmount.trim();
  const match = VALID_DECIMAL_PATTERN.exec(trimmed);
  if (!match) {
    throw new Error(`Invalid monetary amount format: "${rawAmount}"`);
  }

  const sign = match[1] === '-' ? -1 : 1;
  const wholePart = match[2] ?? '0';
  const fractionalPart = match[3] ?? '';
  const exponent = CURRENCY_EXPONENTS[currency];

  if (fractionalPart.length > exponent) {
    throw new Error(
      `Amount "${rawAmount}" exceeds ${exponent} decimal places for currency ${currency}`,
    );
  }

  const paddedFraction = fractionalPart.padEnd(exponent, '0');
  const combined = `${wholePart}${paddedFraction}`;
  const amountMinor = sign * Number(combined);

  return createMoney(amountMinor === 0 ? 0 : amountMinor, currency);
}

export function addMoney(left: Money, right: Money): Money {
  if (left.currency !== right.currency) {
    throw new Error(`Currency mismatch: cannot add ${left.currency} and ${right.currency}`);
  }
  return createMoney(left.amountMinor + right.amountMinor, left.currency);
}

export function formatMinorToMajorString(money: Money): string {
  const exponent = CURRENCY_EXPONENTS[money.currency];
  const isNegative = money.amountMinor < 0;
  const digits = Math.abs(money.amountMinor).toString().padStart(exponent + 1, '0');
  if (exponent === 0) {
    return `${isNegative ? '-' : ''}${digits}`;
  }
  const splitIndex = digits.length - exponent;
  return `${isNegative ? '-' : ''}${digits.slice(0, splitIndex)}.${digits.slice(splitIndex)}`;
}

const CURRENCY_FORMATTER_CACHE = new Map<string, Intl.NumberFormat>();

function getCurrencyFormatter(locale: string, currency: CurrencyCode): Intl.NumberFormat {
  const key = `${locale}:${currency}`;
  const cached = CURRENCY_FORMATTER_CACHE.get(key);
  if (cached) {
    return cached;
  }
  const exponent = CURRENCY_EXPONENTS[currency];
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
  const exponent = CURRENCY_EXPONENTS[money.currency];
  const divisor = 10 ** exponent;
  return getCurrencyFormatter(locale, money.currency).format(money.amountMinor / divisor);
}
