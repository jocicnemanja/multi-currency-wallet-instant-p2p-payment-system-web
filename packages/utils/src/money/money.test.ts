import { describe, expect, it } from 'vitest';
import {
  addMoney,
  createMoney,
  formatCurrency,
  formatMinorToMajorString,
  parseMajorToMinor,
} from './money';

describe('money', () => {
  it('parses decimal strings without floating-point errors', () => {
    expect(parseMajorToMinor('19.99', 'USD')).toEqual({ amountMinor: 1999, currency: 'USD' });
    expect(parseMajorToMinor('10', 'USD')).toEqual({ amountMinor: 1000, currency: 'USD' });
    expect(parseMajorToMinor('1000', 'JPY')).toEqual({ amountMinor: 1000, currency: 'JPY' });
    expect(parseMajorToMinor('1.234', 'KWD')).toEqual({ amountMinor: 1234, currency: 'KWD' });
    expect(parseMajorToMinor('-0.00', 'USD')).toEqual({ amountMinor: 0, currency: 'USD' });
  });

  it('rejects excess precision and currency mismatch', () => {
    expect(() => parseMajorToMinor('10.123', 'USD')).toThrow();
    expect(() => addMoney(createMoney(100, 'USD'), createMoney(100, 'EUR'))).toThrow();
  });

  it('adds and formats money using ISO exponents', () => {
    const sum = addMoney(createMoney(1050, 'USD'), createMoney(450, 'USD'));
    expect(sum).toEqual({ amountMinor: 1500, currency: 'USD' });
    expect(formatCurrency(sum, 'en-US')).toContain('15.00');
  });

  it('formats integer minor units back to decimal input strings without floats', () => {
    expect(formatMinorToMajorString(createMoney(1999, 'USD'))).toBe('19.99');
    expect(formatMinorToMajorString(createMoney(5, 'USD'))).toBe('0.05');
    expect(formatMinorToMajorString(createMoney(-250, 'USD'))).toBe('-2.50');
    expect(formatMinorToMajorString(createMoney(1000, 'JPY'))).toBe('1000');
    expect(formatMinorToMajorString(createMoney(1234, 'KWD'))).toBe('1.234');
  });
});
