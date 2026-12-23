import { describe, expect, it } from 'vitest';

import {
  addMoney,
  createMoney,
  formatMoney,
  fromMinor,
  getCurrencyExponent,
  subtractMoney,
  toMinor,
} from './money';

describe('money domain (ISO 4217 integer minor units)', () => {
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

  it('refuses too many decimals at boundary parsing', () => {
    expect(() => toMinor('12.345', 'USD')).toThrow(/Too many decimal places/);
    expect(() => toMinor('10.5', 'JPY')).toThrow(/Too many decimal places/);
    expect(() => toMinor('1.2345', 'KWD')).toThrow(/Too many decimal places/);
  });

  it('refuses unknown currency codes', () => {
    expect(() => getCurrencyExponent('XYZ')).toThrow(/Unsupported ISO 4217 currency/);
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
    expect(formatMoney(createMoney(125000, 'USD'), 'en-US')).toBe('$1,250.00');
    expect(formatMoney(createMoney(1500, 'JPY'), 'en-US')).toBe('¥1,500');
    expect(formatMoney(createMoney(12345, 'KWD'), 'en-US')).toContain('12.345');
  });
});
