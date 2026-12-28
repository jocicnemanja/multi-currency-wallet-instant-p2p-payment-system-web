import { describe, expect, it } from 'vitest';
import {
  addMoney,
  allocateMoney,
  applyRate,
  compareMoney,
  convertMoney,
  createMoney,
  formatCurrency,
  formatMinorToMajorString,
  fromMinor,
  getCurrencyExponent,
  isSupportedCurrency,
  parseMajorToMinor,
  subtractMoney,
  toMinor,
  type CurrencyCode,
} from './money';

describe('@repo/money (ISO 4217 integer minor units)', () => {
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

  it('parses decimal strings without floating-point drift', () => {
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
    expect(() => parseMajorToMinor('Infinity', 'USD')).toThrow();
  });

  it('refuses unknown currency codes and non-integer minor units', () => {
    expect(isSupportedCurrency('USD')).toBe(true);
    expect(isSupportedCurrency('RSD')).toBe(true);
    expect(isSupportedCurrency('XYZ')).toBe(false);
    expect(() => getCurrencyExponent('XYZ')).toThrow(/Unsupported ISO 4217 currency/);
    expect(() => createMoney(100, 'XYZ' as CurrencyCode)).toThrow(/Unsupported ISO 4217 currency/);
    expect(() => createMoney(12.34, 'USD')).toThrow(/safe integer/);
  });

  it('refuses adding, subtracting, or comparing mixed currencies', () => {
    const usd = createMoney(1000, 'USD');
    const eur = createMoney(1000, 'EUR');

    expect(() => addMoney(usd, eur)).toThrow(/mixed currencies/i);
    expect(() => subtractMoney(usd, eur)).toThrow(/mixed currencies/i);
    expect(() => compareMoney(usd, eur)).toThrow(/mixed currencies/i);
  });

  it('adds, subtracts, and compares matching currencies accurately in minor units', () => {
    const a = createMoney(1005, 'USD');
    const b = createMoney(2095, 'USD');

    expect(addMoney(a, b)).toEqual({ amountMinor: 3100, currency: 'USD' });
    expect(subtractMoney(b, a)).toEqual({ amountMinor: 1090, currency: 'USD' });
    expect(compareMoney(a, b)).toBe(-1);
    expect(compareMoney(b, a)).toBe(1);
    expect(compareMoney(a, createMoney(1005, 'USD'))).toBe(0);
  });

  it('allocates amounts via largest-remainder preserving exact sum, zero ratios, and refund symmetry', () => {
    const splitPositive = allocateMoney(createMoney(100, 'USD'), [1, 1, 1]);
    expect(splitPositive.map((m) => m.amountMinor)).toEqual([34, 33, 33]);

    const splitNegative = allocateMoney(createMoney(-100, 'USD'), [1, 1, 1]);
    expect(splitNegative.map((m) => m.amountMinor)).toEqual([-34, -33, -33]);

    const withZeroRatio = allocateMoney(createMoney(100, 'KWD'), [0, 1, 2]);
    expect(withZeroRatio.map((m) => m.amountMinor)).toEqual([0, 33, 67]);

    const testAmounts = [0, 1, -1, 7, -7, 100, -100, 9999, -9999, 123456];
    const testRatios = [
      [1, 1, 1],
      [0, 3, 7, 0],
      [50, 30, 20],
      [1, 2, 3, 5, 8],
    ];

    for (const amount of testAmounts) {
      for (const ratios of testRatios) {
        const parts = allocateMoney(createMoney(amount, 'EUR'), ratios);
        const sum = parts.reduce((acc, part) => acc + part.amountMinor, 0);
        const ratioSum = ratios.reduce((acc, r) => acc + r, 0);

        expect(sum).toBe(amount);
        parts.forEach((part, idx) => {
          const exactShare = (amount * (ratios[idx] ?? 0)) / ratioSum;
          expect(Math.abs(part.amountMinor - exactShare)).toBeLessThan(1);
          if (ratios[idx] === 0) {
            expect(part.amountMinor).toBe(0);
          }
        });
      }
    }
  });

  it('applies decimal string rates with named HALF_EVEN and HALF_UP rounding policies', () => {
    const base = createMoney(1000, 'USD');
    expect(applyRate(base, '0.0325', 'HALF_EVEN')).toEqual({ amountMinor: 32, currency: 'USD' });
    expect(applyRate(base, '0.0325', 'HALF_UP')).toEqual({ amountMinor: 33, currency: 'USD' });

    const negativeBase = createMoney(-1000, 'USD');
    expect(applyRate(negativeBase, '0.0325', 'HALF_EVEN')).toEqual({
      amountMinor: -32,
      currency: 'USD',
    });
    expect(applyRate(negativeBase, '0.0325', 'HALF_UP')).toEqual({
      amountMinor: -33,
      currency: 'USD',
    });

    expect(() => applyRate(base, '3.25%')).toThrow(/Invalid rate decimal format/);
  });

  it('converts across currencies with different ISO 4217 exponents and records rate provenance', () => {
    const meta = { source: 'ECB', timestamp: '2026-12-28T08:00:00Z' };

    // 1000 USD minor ($10.00) at 150.5 JPY/USD = 1505 JPY minor (¥1,505)
    const usdToJpy = convertMoney(createMoney(1000, 'USD'), 'JPY', '150.5', meta);
    expect(usdToJpy.amount).toEqual({ amountMinor: 1505, currency: 'JPY' });
    expect(usdToJpy.rate).toBe('150.5');
    expect(usdToJpy.rateSource).toBe('ECB');

    // 1000 USD minor ($10.00) at 0.3075 KWD/USD = 3075 KWD minor (3.075 KWD)
    const usdToKwd = convertMoney(createMoney(1000, 'USD'), 'KWD', '0.3075', meta);
    expect(usdToKwd.amount).toEqual({ amountMinor: 3075, currency: 'KWD' });

    expect(() => convertMoney(createMoney(1000, 'USD'), 'EUR', '0', meta)).toThrow(/positive/);
    expect(() => convertMoney(createMoney(1000, 'USD'), 'EUR', '-0.92', meta)).toThrow(/positive/);
  });

  it('formats money respecting currency decimal exponents and major strings', () => {
    expect(formatCurrency(createMoney(125000, 'USD'), 'en-US')).toBe('$1,250.00');
    expect(formatCurrency(createMoney(1500, 'JPY'), 'en-US')).toBe('¥1,500');
    expect(formatCurrency(createMoney(12345, 'KWD'), 'en-US')).toContain('12.345');

    expect(formatMinorToMajorString(createMoney(1999, 'USD'))).toBe('19.99');
    expect(formatMinorToMajorString(createMoney(5, 'USD'))).toBe('0.05');
    expect(formatMinorToMajorString(createMoney(-250, 'USD'))).toBe('-2.50');
    expect(formatMinorToMajorString(createMoney(1000, 'JPY'))).toBe('1000');
    expect(formatMinorToMajorString(createMoney(1234, 'KWD'))).toBe('1.234');
  });
});
