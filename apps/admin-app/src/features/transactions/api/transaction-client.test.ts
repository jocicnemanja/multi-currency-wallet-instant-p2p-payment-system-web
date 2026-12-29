import { createMoney } from '@repo/money';
import { ApiError, HttpClient, createRetryPolicy } from '@repo/sdk';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { CreateTransactionInput } from '../model/transaction';
import { TRANSACTION_FIXTURES } from '../testing/transaction-fixtures';
import { resetTransactionsStore, transactionHandlers } from '../testing/transaction-handlers';
import {
  createTransaction,
  deleteTransaction,
  exportTransactions,
  getTransaction,
  listTransactions,
  updateTransaction,
  updateTransactionStatus,
} from './transaction-client';

const server = setupServer(...transactionHandlers);
let client: HttpClient;
const EXISTING = TRANSACTION_FIXTURES[0]!;
const INPUT: CreateTransactionInput = {
  description: 'Cloud hosting',
  counterpartyName: 'Acme Cloud',
  amount: createMoney(15000, 'USD'),
  direction: 'DEBIT',
  category: 'INFRASTRUCTURE',
  occurredAt: '2026-12-01',
};

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  // HttpClient captures fetch on construction, so create it after MSW has patched fetch.
  client = new HttpClient({
    baseUrl: 'http://localhost/api',
    retryPolicy: createRetryPolicy({ maxRetries: 1, baseDelayMs: 1, maxDelayMs: 5, jitter: false }),
  });
});
afterEach(() => {
  server.resetHandlers();
  resetTransactionsStore();
});
afterAll(() => server.close());

describe('transaction-client', () => {
  it('lists a filtered page sorted by signed amount', async () => {
    const page = await listTransactions(client, {
      page: 0,
      size: 5,
      sort: 'amountMinor,desc',
      currency: 'EUR',
    });
    const signed = page.content.map((tx) =>
      tx.direction === 'DEBIT' ? -tx.amount.amountMinor : tx.amount.amountMinor,
    );

    expect(page.content.length).toBeGreaterThan(1);
    expect(page.content.every((tx) => tx.amount.currency === 'EUR')).toBe(true);
    expect(signed).toEqual([...signed].sort((a, b) => b - a));
  });

  it('exports all filtered transactions across pages without pagination truncation', async () => {
    const firstPage = await listTransactions(client, {
      page: 0,
      size: 2,
      sort: 'amountMinor,desc',
      currency: 'USD',
    });
    const exported = await exportTransactions(client, {
      sort: 'amountMinor,desc',
      currency: 'USD',
    });

    expect(firstPage.content).toHaveLength(2);
    expect(exported.length).toBe(firstPage.totalElements);
    expect(exported.length).toBeGreaterThan(firstPage.content.length);
    expect(exported.every((tx) => tx.amount.currency === 'USD')).toBe(true);
  });

  it('enforces idempotency: replays matching payload, rejects payload mismatch (409), and deduplicates concurrent requests', async () => {
    const created = await createTransaction(client, INPUT, 'key-1');
    const replayed = await createTransaction(client, INPUT, 'key-1');

    expect(created).toMatchObject({ status: 'PENDING', amount: INPUT.amount });
    expect(replayed.id).toBe(created.id);

    await expect(
      createTransaction(client, { ...INPUT, amount: createMoney(99900, 'USD') }, 'key-1'),
    ).rejects.toMatchObject({
      status: 409,
      errorCode: 'IDEMPOTENCY_KEY_CONFLICT',
    });

    const [concurrentA, concurrentB] = await Promise.all([
      createTransaction(client, INPUT, 'key-concurrent'),
      createTransaction(client, INPUT, 'key-concurrent'),
    ]);
    expect(concurrentA.id).toBe(concurrentB.id);
  });

  it('retries transient 503 with the same Idempotency-Key without creating duplicates', async () => {
    server.use(
      http.post(
        '*/v1/transactions',
        () => HttpResponse.json({ message: 'Service unavailable' }, { status: 503 }),
        { once: true },
      ),
    );

    const created = await createTransaction(client, INPUT, 'key-503');
    const replay = await createTransaction(client, INPUT, 'key-503');
    expect(created.id).toBe(replay.id);
  });

  it('gets, updates, and deletes a transaction', async () => {
    expect((await getTransaction(client, EXISTING.id)).referenceCode).toBe(EXISTING.reference_code);

    const updated = await updateTransaction(client, EXISTING.id, { description: 'Updated' });
    expect(updated.description).toBe('Updated');
    expect(updated.amount.amountMinor).toBe(EXISTING.amount_minor);

    await deleteTransaction(client, EXISTING.id);
    await expect(getTransaction(client, EXISTING.id)).rejects.toMatchObject({ status: 404 });
  });

  it('advances the status and rejects invalid transitions', async () => {
    expect((await updateTransactionStatus(client, 'txn-2003', 'POSTED')).status).toBe('POSTED');
    await expect(updateTransactionStatus(client, 'txn-2006', 'POSTED')).rejects.toMatchObject({
      status: 409,
    });
  });

  it('exposes field errors from a rejected request', async () => {
    server.use(
      http.post('*/v1/transactions', () =>
        HttpResponse.json(
          { message: 'Invalid', field_errors: { amount_minor: ['Too large'] } },
          { status: 422 },
        ),
      ),
    );
    const error = await createTransaction(client, INPUT, 'key-2').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).fieldErrors).toEqual({ amount_minor: ['Too large'] });
  });
});
