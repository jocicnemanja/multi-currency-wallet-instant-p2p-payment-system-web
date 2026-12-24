import { createMoney } from '@repo/utils';
import type { Transaction, TransactionStatus } from '../types/transaction';

const INITIAL_TRANSACTIONS: readonly Transaction[] = [
  { id: 'txn-2001', referenceCode: 'TXN-2026-0001', description: 'Enterprise annual license', counterpartyName: 'Nordic Cloud AB', amount: createMoney(450000, 'EUR'), status: 'POSTED', direction: 'CREDIT', category: 'INVOICE', occurredAt: '2026-12-22T14:30:00Z', createdAt: '2026-12-22T14:30:05Z' },
  { id: 'txn-2002', referenceCode: 'TXN-2026-0002', description: 'December cloud compute', counterpartyName: 'AWS EMEA SARL', amount: createMoney(128450, 'USD'), status: 'POSTED', direction: 'DEBIT', category: 'INFRASTRUCTURE', occurredAt: '2026-12-21T09:15:00Z', createdAt: '2026-12-21T09:15:05Z' },
  { id: 'txn-2003', referenceCode: 'TXN-2026-0003', description: 'Card acquirer settlement batch #88', counterpartyName: 'Adyen NV', amount: createMoney(912500, 'EUR'), status: 'PENDING', direction: 'CREDIT', category: 'SETTLEMENT', occurredAt: '2026-12-20T18:00:00Z', createdAt: '2026-12-20T18:00:05Z' },
  { id: 'txn-2004', referenceCode: 'TXN-2026-0004', description: 'Monthly engineering payroll', counterpartyName: 'Deel Inc.', amount: createMoney(1850000, 'USD'), status: 'POSTED', direction: 'DEBIT', category: 'PAYROLL', occurredAt: '2026-12-19T11:00:00Z', createdAt: '2026-12-19T11:00:05Z' },
  { id: 'txn-2005', referenceCode: 'TXN-2026-0005', description: 'Tokyo office fiber & colocation', counterpartyName: 'NTT Communications', amount: createMoney(245000, 'JPY'), status: 'POSTED', direction: 'DEBIT', category: 'INFRASTRUCTURE', occurredAt: '2026-12-18T06:45:00Z', createdAt: '2026-12-18T06:45:05Z' },
  { id: 'txn-2006', referenceCode: 'TXN-2026-0006', description: 'Duplicate charge refund', counterpartyName: 'Acme Retail Ltd', amount: createMoney(34900, 'USD'), status: 'REVERSED', direction: 'DEBIT', category: 'REFUND', occurredAt: '2026-12-17T16:20:00Z', createdAt: '2026-12-17T16:20:05Z' },
  { id: 'txn-2007', referenceCode: 'TXN-2026-0007', description: 'Kuwait partner consulting retainer', counterpartyName: 'Gulf FinTech WLL', amount: createMoney(1250500, 'KWD'), status: 'PENDING', direction: 'CREDIT', category: 'INVOICE', occurredAt: '2026-12-16T10:05:00Z', createdAt: '2026-12-16T10:05:05Z' },
  { id: 'txn-2008', referenceCode: 'TXN-2026-0008', description: 'Observability platform renewal', counterpartyName: 'Datadog Inc.', amount: createMoney(64200, 'USD'), status: 'FAILED', direction: 'DEBIT', category: 'SUBSCRIPTION', occurredAt: '2026-12-15T13:40:00Z', createdAt: '2026-12-15T13:40:05Z' },
  { id: 'txn-2009', referenceCode: 'TXN-2026-0009', description: 'Q4 API usage settlement', counterpartyName: 'Stripe Payments Europe', amount: createMoney(675000, 'EUR'), status: 'POSTED', direction: 'CREDIT', category: 'SETTLEMENT', occurredAt: '2026-12-14T17:55:00Z', createdAt: '2026-12-14T17:55:05Z' },
  { id: 'txn-2010', referenceCode: 'TXN-2026-0010', description: 'Enterprise seat expansion', counterpartyName: 'Helvetia Bank AG', amount: createMoney(320000, 'EUR'), status: 'POSTED', direction: 'CREDIT', category: 'INVOICE', occurredAt: '2026-12-13T08:25:00Z', createdAt: '2026-12-13T08:25:05Z' },
  { id: 'txn-2011', referenceCode: 'TXN-2026-0011', description: 'CI/CD runner capacity', counterpartyName: 'GitHub Inc.', amount: createMoney(18900, 'USD'), status: 'POSTED', direction: 'DEBIT', category: 'SUBSCRIPTION', occurredAt: '2026-12-12T15:10:00Z', createdAt: '2026-12-12T15:10:05Z' },
  { id: 'txn-2012', referenceCode: 'TXN-2026-0012', description: 'Osaka merchant payout settlement', counterpartyName: 'Rakuten Pay', amount: createMoney(890000, 'JPY'), status: 'PENDING', direction: 'CREDIT', category: 'SETTLEMENT', occurredAt: '2026-12-11T04:30:00Z', createdAt: '2026-12-11T04:30:05Z' },
  { id: 'txn-2013', referenceCode: 'TXN-2026-0013', description: 'Customer SLA credit refund', counterpartyName: 'BlueWave Logistics', amount: createMoney(15000, 'EUR'), status: 'POSTED', direction: 'DEBIT', category: 'REFUND', occurredAt: '2026-12-10T12:00:00Z', createdAt: '2026-12-10T12:00:05Z' },
  { id: 'txn-2014', referenceCode: 'TXN-2026-0014', description: 'Security audit milestone 2', counterpartyName: 'Trail of Bits', amount: createMoney(280000, 'USD'), status: 'PENDING', direction: 'DEBIT', category: 'INVOICE', occurredAt: '2026-12-09T19:15:00Z', createdAt: '2026-12-09T19:15:05Z' },
  { id: 'txn-2015', referenceCode: 'TXN-2026-0015', description: 'Managed Postgres cluster', counterpartyName: 'Supabase Inc.', amount: createMoney(49900, 'USD'), status: 'POSTED', direction: 'DEBIT', category: 'INFRASTRUCTURE', occurredAt: '2026-12-08T10:50:00Z', createdAt: '2026-12-08T10:50:05Z' },
  { id: 'txn-2016', referenceCode: 'TXN-2026-0016', description: 'B2B platform subscription', counterpartyName: 'Balkan Commerce d.o.o.', amount: createMoney(195000, 'EUR'), status: 'POSTED', direction: 'CREDIT', category: 'SUBSCRIPTION', occurredAt: '2026-12-07T09:05:00Z', createdAt: '2026-12-07T09:05:05Z' },
  { id: 'txn-2017', referenceCode: 'TXN-2026-0017', description: 'Kuwait gateway settlement', counterpartyName: 'KNET Clearing', amount: createMoney(840250, 'KWD'), status: 'POSTED', direction: 'CREDIT', category: 'SETTLEMENT', occurredAt: '2026-12-06T14:15:00Z', createdAt: '2026-12-06T14:15:05Z' },
  { id: 'txn-2018', referenceCode: 'TXN-2026-0018', description: 'Wire transfer retry rejected', counterpartyName: 'Meridian Freight', amount: createMoney(72500, 'USD'), status: 'FAILED', direction: 'DEBIT', category: 'INVOICE', occurredAt: '2026-12-05T16:40:00Z', createdAt: '2026-12-05T16:40:05Z' },
  { id: 'txn-2019', referenceCode: 'TXN-2026-0019', description: 'Design system seats', counterpartyName: 'Figma Inc.', amount: createMoney(14400, 'USD'), status: 'POSTED', direction: 'DEBIT', category: 'SUBSCRIPTION', occurredAt: '2026-12-04T11:30:00Z', createdAt: '2026-12-04T11:30:05Z' },
  { id: 'txn-2020', referenceCode: 'TXN-2026-0020', description: 'Contractor payout batch', counterpartyName: 'Wise Business', amount: createMoney(410000, 'EUR'), status: 'POSTED', direction: 'DEBIT', category: 'PAYROLL', occurredAt: '2026-12-03T13:20:00Z', createdAt: '2026-12-03T13:20:05Z' },
];

let transactionsStore: Transaction[] = INITIAL_TRANSACTIONS.map((tx) => ({
  ...tx,
  amount: { ...tx.amount },
}));

export function getMockTransactions(): readonly Transaction[] {
  return transactionsStore;
}

export function updateMockTransactionStatus(
  transactionId: string,
  status: TransactionStatus,
): Transaction | null {
  const index = transactionsStore.findIndex((tx) => tx.id === transactionId);
  if (index === -1) {
    return null;
  }
  const current = transactionsStore[index];
  if (!current) {
    return null;
  }
  const updated: Transaction = { ...current, status };
  transactionsStore = transactionsStore.map((item, idx) => (idx === index ? updated : item));
  return updated;
}

export function resetMockTransactions(): void {
  transactionsStore = INITIAL_TRANSACTIONS.map((tx) => ({
    ...tx,
    amount: { ...tx.amount },
  }));
}
