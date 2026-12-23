import type { SpringPage } from '../../../types/spring-page';
import { getAvailableStatusAction, queryTransactionsPage } from '../domain/transaction-rules';
import type { Transaction, TransactionListQuery } from '../types/transaction';
import { getMockTransactions, updateMockTransactionStatus } from './transaction-mock-db';

const DEFAULT_LATENCY_MS = 180;
let simulatedLatencyMs = DEFAULT_LATENCY_MS;

export function setTransactionApiLatency(ms: number): void {
  simulatedLatencyMs = Math.max(0, ms);
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Request aborted', 'AbortError'));
    };

    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Simulated Spring Boot REST API endpoint:
 * GET /api/v1/transactions?page=0&size=10&sort=occurredAt,desc&search=...&status=...&direction=...&category=...&currency=...
 * Returns an authentic Spring Data `Page<Transaction>` JSON response.
 */
export async function fetchTransactionsPage(
  query: TransactionListQuery,
  signal?: AbortSignal,
): Promise<SpringPage<Transaction>> {
  await wait(simulatedLatencyMs, signal);
  return queryTransactionsPage(getMockTransactions(), query);
}

/**
 * Simulated Spring Boot REST API endpoint:
 * PATCH /api/v1/transactions/{id}/status
 */
export async function advanceTransactionStatus(transactionId: string): Promise<Transaction> {
  await wait(Math.min(simulatedLatencyMs, 120));
  const existing = getMockTransactions().find((tx) => tx.id === transactionId);
  if (!existing) {
    throw new Error(`Transaction ${transactionId} was not found.`);
  }
  const action = getAvailableStatusAction(existing.status);
  if (!action) {
    throw new Error(`Transaction ${transactionId} is already ${existing.status}.`);
  }
  const updated = updateMockTransactionStatus(transactionId, action.nextStatus);
  if (!updated) {
    throw new Error(`Failed to update transaction ${transactionId}.`);
  }
  return updated;
}
