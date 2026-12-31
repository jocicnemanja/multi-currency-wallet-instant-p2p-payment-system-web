import { createMoney } from '@repo/money';
import { describe, expect, it } from 'vitest';
import type { Wallet } from '../model/wallet';
import { buildWalletsCsvFilename, formatWalletsCsv } from './wallet-csv';

describe('wallet-csv', () => {
  it('builds deterministic filenames for unfiltered and filtered exports', () => {
    const now = new Date('2026-12-30T10:00:00.000Z');
    expect(buildWalletsCsvFilename({ now })).toBe('wallets-2026-12-30.csv');
    expect(buildWalletsCsvFilename({ filtered: true, now })).toBe('wallets-filtered-2026-12-30.csv');
  });

  it('serializes 0-, 2-, and 3-decimal currencies, derived totalBalance, quotes, and formula neutralization', () => {
    const wallets: readonly Wallet[] = [
      {
        id: 'wlt-1',
        walletCode: 'WLT-1',
        label: 'Main, "Ops"',
        ownerId: 'org-1',
        ownerName: '=SUM(A1:A2)',
        accountType: 'MERCHANT',
        availableBalance: createMoney(125_050, 'USD'),
        reservedBalance: createMoney(25_025, 'USD'),
        dailyLimit: createMoney(1_000_000, 'USD'),
        status: 'ACTIVE',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
      {
        id: 'wlt-2',
        walletCode: 'WLT-2',
        label: '+Tokyo Pool',
        ownerId: 'org-2',
        ownerName: '@admin',
        accountType: 'TREASURY',
        availableBalance: createMoney(245_000, 'JPY'),
        reservedBalance: createMoney(15_000, 'JPY'),
        dailyLimit: createMoney(5_000_000, 'JPY'),
        status: 'ACTIVE',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-12-02T00:00:00.000Z',
      },
      {
        id: 'wlt-3',
        walletCode: 'WLT-3',
        label: '-Kuwait',
        ownerId: 'org-3',
        ownerName: 'Gulf Co',
        accountType: 'ESCROW',
        availableBalance: createMoney(45_250, 'KWD'),
        reservedBalance: createMoney(5_125, 'KWD'),
        dailyLimit: createMoney(500_000, 'KWD'),
        status: 'FROZEN',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-12-03T00:00:00.000Z',
      },
    ];

    const csv = formatWalletsCsv(wallets);
    const lines = csv.split('\n');

    expect(lines[0]).toBe(
      'id,walletCode,label,ownerId,ownerName,accountType,currency,availableBalance,reservedBalance,totalBalance,dailyLimit,status,updatedAt',
    );
    expect(lines[1]).toContain('"Main, ""Ops"""');
    expect(lines[1]).toContain("'=SUM(A1:A2)");
    expect(lines[1]).toContain('USD,1250.50,250.25,1500.75,10000.00,ACTIVE');
    expect(lines[2]).toContain("'+Tokyo Pool");
    expect(lines[2]).toContain("'@admin");
    expect(lines[2]).toContain('JPY,245000,15000,260000,5000000,ACTIVE');
    expect(lines[3]).toContain("'-Kuwait");
    expect(lines[3]).toContain('KWD,45.250,5.125,50.375,500.000,FROZEN');
  });
});
