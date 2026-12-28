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

/**
 * Single named rounding policy applied once when exiting a higher-precision calculation.
 * - `HALF_EVEN`: Bankers' rounding (round ties to nearest even minor unit).
 * - `HALF_UP`: Standard commercial rounding (round ties away from zero).
 */
export type RoundingMode = 'HALF_EVEN' | 'HALF_UP';

export interface Money {
  readonly amountMinor: number;
  readonly currency: CurrencyCode;
}

export interface RateConversionMetadata {
  readonly source: string;
  readonly timestamp: string;
}

export interface ConvertedMoney {
  readonly amount: Money;
  readonly sourceAmount: Money;
  readonly rate: string;
  readonly rateSource: string;
  readonly rateTimestamp: string;
  readonly roundingMode: RoundingMode;
}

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
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE_BIGINT = BigInt(Number.MIN_SAFE_INTEGER);

interface ScaledDecimal {
  readonly sign: 1n | -1n;
  readonly digits: bigint;
  readonly scale: number;
}

function parseScaledDecimal(raw: string, label: string): ScaledDecimal {
  const trimmed = raw.trim();
  const match = VALID_DECIMAL_PATTERN.exec(trimmed);
  if (!match) {
    throw new RangeError(`Invalid ${label} decimal format: "${raw}"`);
  }

  const sign: 1n | -1n = match[1] ? -1n : 1n;
  const integerPart = match[2] ?? '0';
  const fractionalPart = match[3] ?? '';
  const digits = BigInt(`${integerPart}${fractionalPart}`);

  return {
    sign,
    digits,
    scale: fractionalPart.length,
  };
}

function toSafeMinorNumber(value: bigint, context: string): number {
  if (value > MAX_SAFE_BIGINT || value < MIN_SAFE_BIGINT) {
    throw new RangeError(`Monetary result exceeds safe integer range (${context}): ${value.toString()}`);
  }
  const num = Number(value);
  return num === 0 ? 0 : num;
}

function divideAndRoundBigInt(
  numerator: bigint,
  denominator: bigint,
  roundingMode: RoundingMode,
): bigint {
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  if (remainder === 0n) {
    return quotient;
  }

  const sign = numerator < 0n ? -1n : 1n;
  const absRemainder = remainder < 0n ? -remainder : remainder;
  const twiceRemainder = absRemainder * 2n;

  if (twiceRemainder > denominator) {
    return quotient + sign;
  }
  if (twiceRemainder < denominator) {
    return quotient;
  }

  if (roundingMode === 'HALF_UP') {
    return quotient + sign;
  }

  return quotient % 2n === 0n ? quotient : quotient + sign;
}

export function isSupportedCurrency(code: string): code is CurrencyCode {
  return Object.prototype.hasOwnProperty.call(CURRENCY_EXPONENTS, code);
}

export function assertSupportedCurrency(code: string): CurrencyCode {
  if (isSupportedCurrency(code)) {
    return code;
  }
  throw new RangeError(`Unsupported ISO 4217 currency code: "${code}"`);
}

export function getCurrencyExponent(currency: string): CurrencyExponent {
  return CURRENCY_EXPONENTS[assertSupportedCurrency(currency)];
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
  const parsed = parseScaledDecimal(decimalInput, 'monetary amount');

  if (parsed.scale > exponent) {
    throw new RangeError(
      `Too many decimal places for ${currency} (max ${exponent}): "${decimalInput}"`,
    );
  }

  const scaleFactor = 10n ** BigInt(exponent - parsed.scale);
  const scaled = parsed.sign * parsed.digits * scaleFactor;
  return toSafeMinorNumber(scaled, decimalInput);
}

export function parseMajorToMinor(rawAmount: string, currency: CurrencyCode): Money {
  return createMoney(toMinor(rawAmount, currency), currency);
}

function assertSameCurrency(left: Money, right: Money, operation: string): CurrencyCode {
  if (left.currency !== right.currency) {
    throw new RangeError(
      `Cannot ${operation} mixed currencies: ${left.currency} and ${right.currency}`,
    );
  }
  return left.currency;
}

export function addMoney(left: Money, right: Money): Money {
  const currency = assertSameCurrency(left, right, 'add');
  return createMoney(left.amountMinor + right.amountMinor, currency);
}

export function subtractMoney(left: Money, right: Money): Money {
  const currency = assertSameCurrency(left, right, 'subtract');
  return createMoney(left.amountMinor - right.amountMinor, currency);
}

export function compareMoney(left: Money, right: Money): -1 | 0 | 1 {
  assertSameCurrency(left, right, 'compare');
  if (left.amountMinor < right.amountMinor) {
    return -1;
  }
  if (left.amountMinor > right.amountMinor) {
    return 1;
  }
  return 0;
}

/**
 * Splits `money` proportionally across `ratios` using the largest-remainder method.
 * Guarantees exact sum preservation across positive and negative amounts, zero allocation
 * for zero ratios, and refund symmetry (`allocate(-x, r)` equals `-allocate(x, r)`).
 */
export function allocateMoney(money: Money, ratios: readonly number[]): Money[] {
  createMoney(money.amountMinor, money.currency);
  if (ratios.length === 0) {
    throw new RangeError('Allocation requires at least one ratio');
  }

  const parsedRatios = ratios.map((ratio, index) => {
    if (!Number.isFinite(ratio) || ratio < 0) {
      throw new RangeError(`Invalid allocation ratio at index ${index}: ${String(ratio)}`);
    }
    return parseScaledDecimal(ratio.toString(), 'allocation ratio');
  });

  const maxScale = parsedRatios.reduce((max, item) => Math.max(max, item.scale), 0);
  const weights = parsedRatios.map(
    (item) => item.digits * 10n ** BigInt(maxScale - item.scale),
  );
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0n);

  if (totalWeight <= 0n) {
    throw new RangeError('Allocation ratios must sum to a positive value');
  }

  const sign = money.amountMinor < 0 ? -1n : 1n;
  const absTotal = BigInt(Math.abs(money.amountMinor));

  const shares = weights.map((weight, index) => {
    const exactNumerator = absTotal * weight;
    return {
      index,
      base: exactNumerator / totalWeight,
      remainder: exactNumerator % totalWeight,
    };
  });

  const allocatedBase = shares.reduce((sum, share) => sum + share.base, 0n);
  const leftover = Number(absTotal - allocatedBase);

  const byRemainderDesc = [...shares].sort((a, b) => {
    if (b.remainder !== a.remainder) {
      return b.remainder > a.remainder ? 1 : -1;
    }
    return a.index - b.index;
  });

  const bonusByIndex = new Set<number>();
  for (let i = 0; i < leftover; i += 1) {
    const winner = byRemainderDesc[i];
    if (winner && winner.remainder > 0n) {
      bonusByIndex.add(winner.index);
    }
  }

  return shares.map((share) => {
    const magnitude = share.base + (bonusByIndex.has(share.index) ? 1n : 0n);
    return createMoney(toSafeMinorNumber(sign * magnitude, 'allocateMoney'), money.currency);
  });
}

/**
 * Applies a decimal rate string (e.g. `"0.0325"`) to an integer minor-unit amount
 * and rounds once at calculation exit using the named `roundingMode`.
 */
export function applyRate(
  money: Money,
  rateDecimal: string,
  roundingMode: RoundingMode = 'HALF_EVEN',
): Money {
  createMoney(money.amountMinor, money.currency);
  const rate = parseScaledDecimal(rateDecimal, 'rate');
  const numerator = BigInt(money.amountMinor) * rate.sign * rate.digits;
  const denominator = 10n ** BigInt(rate.scale);
  const rounded = divideAndRoundBigInt(numerator, denominator, roundingMode);
  return createMoney(toSafeMinorNumber(rounded, 'applyRate'), money.currency);
}

/**
 * Converts `money` into `targetCurrency` using a positive decimal FX rate string
 * (target major units per 1 source major unit), scaling properly across ISO 4217 exponents
 * and recording the rate provenance alongside the converted amount.
 */
export function convertMoney(
  money: Money,
  targetCurrency: CurrencyCode,
  rateDecimal: string,
  metadata: RateConversionMetadata,
  roundingMode: RoundingMode = 'HALF_EVEN',
): ConvertedMoney {
  createMoney(money.amountMinor, money.currency);
  const sourceExponent = getCurrencyExponent(money.currency);
  const targetExponent = getCurrencyExponent(targetCurrency);
  const rate = parseScaledDecimal(rateDecimal, 'FX conversion rate');

  if (rate.sign < 0n || rate.digits === 0n) {
    throw new RangeError(`FX conversion rate must be positive, received: "${rateDecimal}"`);
  }
  if (!metadata.source.trim() || !metadata.timestamp.trim()) {
    throw new RangeError('FX conversion requires non-empty rate source and timestamp');
  }

  const numerator =
    BigInt(money.amountMinor) * rate.digits * 10n ** BigInt(targetExponent);
  const denominator = 10n ** BigInt(sourceExponent + rate.scale);
  const convertedMinor = divideAndRoundBigInt(numerator, denominator, roundingMode);

  return {
    amount: createMoney(toSafeMinorNumber(convertedMinor, 'convertMoney'), targetCurrency),
    sourceAmount: money,
    rate: rateDecimal.trim(),
    rateSource: metadata.source,
    rateTimestamp: metadata.timestamp,
    roundingMode,
  };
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
