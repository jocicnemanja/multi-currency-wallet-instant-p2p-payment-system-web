import { describe, expect, it } from 'vitest';
import { walletEditorSchema } from './wallet-editor-schema';

const BASE = {
  label: 'Primary Operating',
  ownerId: 'org-nordic_01',
  ownerName: 'Nordic Freight AB',
  accountType: 'MERCHANT' as const,
  currency: 'USD' as const,
  dailyLimit: '25000.00',
};

describe('wallet-editor-schema', () => {
  it('accepts valid values across 0-, 2-, and 3-decimal currencies', () => {
    expect(walletEditorSchema.safeParse(BASE).success).toBe(true);
    expect(
      walletEditorSchema.safeParse({ ...BASE, currency: 'JPY', dailyLimit: '500000' }).success,
    ).toBe(true);
    expect(
      walletEditorSchema.safeParse({ ...BASE, currency: 'KWD', dailyLimit: '150.125' }).success,
    ).toBe(true);
    expect(
      walletEditorSchema.safeParse({ ...BASE, currency: 'BHD', dailyLimit: '25.5' }).success,
    ).toBe(true);
  });

  it('rejects invalid label, ownerId, and ownerName constraints', () => {
    expect(walletEditorSchema.safeParse({ ...BASE, label: 'A' }).success).toBe(false);
    expect(walletEditorSchema.safeParse({ ...BASE, label: 'A'.repeat(81) }).success).toBe(false);
    expect(walletEditorSchema.safeParse({ ...BASE, ownerId: 'a' }).success).toBe(false);
    expect(walletEditorSchema.safeParse({ ...BASE, ownerId: 'bad owner!' }).success).toBe(false);
    expect(walletEditorSchema.safeParse({ ...BASE, ownerName: 'X' }).success).toBe(false);
    expect(walletEditorSchema.safeParse({ ...BASE, ownerName: 'X'.repeat(121) }).success).toBe(
      false,
    );
  });

  it('rejects excess decimal places per currency exponent, zero/negative limits, and overflow', () => {
    const jpyFraction = walletEditorSchema.safeParse({
      ...BASE,
      currency: 'JPY',
      dailyLimit: '100.5',
    });
    expect(jpyFraction.success).toBe(false);
    expect(jpyFraction.error?.issues[0]?.message).toContain('Too many decimal places for JPY');

    const usdFraction = walletEditorSchema.safeParse({
      ...BASE,
      currency: 'USD',
      dailyLimit: '10.123',
    });
    expect(usdFraction.success).toBe(false);
    expect(usdFraction.error?.issues[0]?.message).toContain('Too many decimal places for USD');

    const kwdFraction = walletEditorSchema.safeParse({
      ...BASE,
      currency: 'KWD',
      dailyLimit: '10.1234',
    });
    expect(kwdFraction.success).toBe(false);
    expect(kwdFraction.error?.issues[0]?.message).toContain('Too many decimal places for KWD');

    expect(walletEditorSchema.safeParse({ ...BASE, dailyLimit: '0' }).success).toBe(false);
    expect(walletEditorSchema.safeParse({ ...BASE, dailyLimit: '-10' }).success).toBe(false);
    expect(walletEditorSchema.safeParse({ ...BASE, dailyLimit: 'abc' }).success).toBe(false);

    const overflow = walletEditorSchema.safeParse({
      ...BASE,
      currency: 'USD',
      dailyLimit: '99999999999999999999',
    });
    expect(overflow.success).toBe(false);
    expect(overflow.error?.issues[0]?.message).toContain('safe integer');
  });
});
