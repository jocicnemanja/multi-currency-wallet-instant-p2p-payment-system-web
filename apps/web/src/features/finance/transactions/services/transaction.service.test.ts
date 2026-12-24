import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { ApiError, HttpClient } from '@repo/api-client';
import { selectAllEntities } from '@repo/utils';
import { resetTransactionsStore, transactionMswHandlers } from '../mocks/transaction.handlers';
import { DEFAULT_TRANSACTION_FILTERS } from '../types/transaction.filters';
import {
  createTransaction,
  deleteTransaction,
  fetchTransactions,
  updateTransaction,
} from './transaction.service';

const server = setupServer(...transactionMswHandlers);

const BASE_URL = 'http://localhost/api';

function createTestClient(): HttpClient {
  return new HttpClient({
    baseUrl: BASE_URL,
    retryPolicy: { maxRetries: 0, baseDelayMs: 0, maxDelayMs: 0, shouldRetry: () => false },
  });
}

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  server.resetHandlers();
  resetTransactionsStore();
});

afterAll(() => {
  server.close();
});

describe('transaction.service', () => {
  it('fetches normalized transactions and summary from the API', async () => {
    const client = createTestClient();
    const result = await fetchTransactions(client, DEFAULT_TRANSACTION_FILTERS);
    const items = selectAllEntities(result.collection);

    expect(items.length).toBeGreaterThan(0);
    expect(result.totalCount).toBe(items.length);
    expect(result.summary.recordCount).toBe(result.totalCount);
    expect(items[0]?.amount.amountMinor).toBeTypeOf('number');
  });

  it('forwards sort_field and sort_direction params when fetching', async () => {
    const client = createTestClient();
    const ascending = await fetchTransactions(client, {
      ...DEFAULT_TRANSACTION_FILTERS,
      sortField: 'amountMinor',
      sortDirection: 'asc',
    });
    const descending = await fetchTransactions(client, {
      ...DEFAULT_TRANSACTION_FILTERS,
      sortField: 'amountMinor',
      sortDirection: 'desc',
    });

    const ascAmounts = selectAllEntities(ascending.collection).map((t) => t.amount.amountMinor);
    const descAmounts = selectAllEntities(descending.collection).map((t) => t.amount.amountMinor);

    expect(ascAmounts[0]).toBeLessThanOrEqual(ascAmounts[ascAmounts.length - 1] ?? 0);
    expect(descAmounts[0]).toBeGreaterThanOrEqual(descAmounts[descAmounts.length - 1] ?? 0);
  });

  it('filters transactions by search and status', async () => {
    const client = createTestClient();
    const baseline = await fetchTransactions(client, DEFAULT_TRANSACTION_FILTERS);
    const first = selectAllEntities(baseline.collection)[0];
    expect(first).toBeDefined();

    const filtered = await fetchTransactions(client, {
      ...DEFAULT_TRANSACTION_FILTERS,
      search: first?.referenceCode ?? '',
      status: first?.status ?? 'all',
    });
    const matches = selectAllEntities(filtered.collection);

    expect(matches.length).toBe(1);
    expect(matches[0]?.id).toBe(first?.id);
  });

  it('sends Idempotency-Key header when creating a transaction', async () => {
    let capturedKey: string | null = null;
    server.use(
      http.post('http://localhost/api/transactions', async ({ request }) => {
        capturedKey = request.headers.get('Idempotency-Key');
        return HttpResponse.json(
          {
            id: 'tx_test_created',
            reference_code: 'REF-999999',
            description: 'Cloud hosting',
            counterparty_name: 'Acme Cloud',
            amount_minor: 15000,
            currency: 'USD',
            status: 'PENDING',
            direction: 'DEBIT',
            category: 'Infrastructure',
            occurred_at: '2026-12-01',
            created_at: '2026-12-01T10:00:00.000Z',
          },
          { status: 201 },
        );
      }),
    );

    const client = createTestClient();
    const created = await createTransaction(
      client,
      {
        description: 'Cloud hosting',
        counterparty_name: 'Acme Cloud',
        amount_minor: 15000,
        currency: 'USD',
        direction: 'DEBIT',
        category: 'Infrastructure',
        occurred_at: '2026-12-01',
      },
      'idem-key-123',
    );

    expect(capturedKey).toBe('idem-key-123');
    expect(created.id).toBe('tx_test_created');
    expect(created.amount.amountMinor).toBe(15000);
  });

  it('updates and deletes an existing transaction', async () => {
    const client = createTestClient();
    const initial = await fetchTransactions(client, DEFAULT_TRANSACTION_FILTERS);
    const target = selectAllEntities(initial.collection)[0];
    expect(target).toBeDefined();

    const updated = await updateTransaction(client, target!.id, {
      description: 'Updated description',
    });
    expect(updated.description).toBe('Updated description');

    await deleteTransaction(client, target!.id);
    const afterDelete = await fetchTransactions(client, DEFAULT_TRANSACTION_FILTERS);
    expect(afterDelete.totalCount).toBe(initial.totalCount - 1);
  });

  it('throws ApiError on 404 when updating a missing transaction', async () => {
    const client = createTestClient();
    await expect(
      updateTransaction(client, 'does-not-exist', { description: 'Nope' }),
    ).rejects.toBeInstanceOf(ApiError);
  });
});
