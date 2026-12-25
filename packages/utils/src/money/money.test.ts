import type { CurrencyCode } from '@repo/types';
import { describe, expect, it } from 'vitest';
import {
  addMoney,
  createMoney,
  formatCurrency,
  formatMinorToMajorString,
  fromMinor,
  getCurrencyExponent,
  isSupportedCurrency,
  parseMajorToMinor,
  subtractMoney,
  toMinor,
} from './money';

describe('money (ISO 4217 integer minor units)', () => {
  it('round-trips toMinor(fromMinor(x, ccy), ccy) for 0, 2, and 3 decimal currencies', () => {
    expect(fromMinor(1234, 'USD')).toBe('12.34');
    expect(toMinor(fromMinor(1234, 'USD'), 'USD')).toBe(1234);

    expect(fromMinor(1500, 'JPY')).toBe('1500');
    expect(toMinor(fromMinor(1500, 'JPY'), 'JPY')).toBe(1500);

    expect(fromMinor(12345, 'KWD')).toBe('12.345');
    expect(toMinor(fromMinor(12345, 'KWD'), 'KWD')).toBe(12345);

    expect(fromMinor(-50, 'EUR')).toBe('-0.50');
    expect(toMinor(fromMinor(-50, 'EUR'), 'EUR')).toBe(-50);
  });

  it('parses decimal strings without floating-point errors', () => {
    expect(parseMajorToMinor('19.99', 'USD')).toEqual({ amountMinor: 1999, currency: 'USD' });
    expect(parseMajorToMinor('10', 'USD')).toEqual({ amountMinor: 1000, currency: 'USD' });
    expect(parseMajorToMinor('1000', 'JPY')).toEqual({ amountMinor: 1000, currency: 'JPY' });
    expect(parseMajorToMinor('1.234', 'KWD')).toEqual({ amountMinor: 1234, currency: 'KWD' });
    expect(parseMajorToMinor('-0.00', 'USD')).toEqual({ amountMinor: 0, currency: 'USD' });
  });

  it('refuses too many decimals and invalid formats at boundary parsing', () => {
    expect(() => toMinor('12.345', 'USD')).toThrow(/Too many decimal places/);
    expect(() => toMinor('10.5', 'JPY')).toThrow(/Too many decimal places/);
    expect(() => toMinor('1.2345', 'KWD')).toThrow(/Too many decimal places/);
    expect(() => parseMajorToMinor('10.123', 'USD')).toThrow();
    expect(() => parseMajorToMinor('NaN', 'USD')).toThrow();
  });

  it('refuses unknown currency codes and non-integer minor units', () => {
    expect(isSupportedCurrency('USD')).toBe(true);
    expect(isSupportedCurrency('RSD')).toBe(true);
    expect(isSupportedCurrency('XYZ')).toBe(false);
    expect(() => getCurrencyExponent('XYZ')).toThrow(/Unsupported ISO 4217 currency/);
    expect(() => createMoney(100, 'XYZ' as CurrencyCode)).toThrow(/Unsupported ISO 4217 currency/);
    expect(() => createMoney(12.34, 'USD')).toThrow(/safe integer/);
  });

  it('refuses adding or subtracting mixed currencies', () => {
    const usd = createMoney(1000, 'USD');
    const eur = createMoney(1000, 'EUR');

    expect(() => addMoney(usd, eur)).toThrow(/mixed currencies/i);
    expect(() => subtractMoney(usd, eur)).toThrow(/mixed currencies/i);
  });

  it('adds and subtracts matching currencies accurately in minor units', () => {
    const a = createMoney(1005, 'USD');
    const b = createMoney(2095, 'USD');

    expect(addMoney(a, b)).toEqual({ amountMinor: 3100, currency: 'USD' });
    expect(subtractMoney(b, a)).toEqual({ amountMinor: 1090, currency: 'USD' });
  });

  it('formats money respecting currency decimal exponents', () => {
    expect(formatCurrency(createMoney(125000, 'USD'), 'en-US')).toBe('$1,250.00');
    expect(formatCurrency(createMoney(1500, 'JPY'), 'en-US')).toBe('¥1,500');
    expect(formatCurrency(createMoney(12345, 'KWD'), 'en-US')).toContain('12.345');
  });

  it('formats integer minor units back to decimal input strings without floats', () => {
    expect(formatMinorToMajorString(createMoney(1999, 'USD'))).toBe('19.99');
    expect(formatMinorToMajorString(createMoney(5, 'USD'))).toBe('0.05');
    expect(formatMinorToMajorString(createMoney(-250, 'USD'))).toBe('-2.50');
    expect(formatMinorToMajorString(createMoney(1000, 'JPY'))).toBe('1000');
    expect(formatMinorToMajorString(createMoney(1234, 'KWD'))).toBe('1.234');
  });
});
