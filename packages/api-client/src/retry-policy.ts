import { isApiError } from './api-error';

export interface RetryPolicy {
  readonly maxRetries: number;
  readonly baseDelayMs: number;
  readonly maxDelayMs: number;
  shouldRetry(error: unknown, attempt: number): boolean;
}

export interface RetryPolicyOptions {
  readonly maxRetries?: number;
  readonly baseDelayMs?: number;
  readonly maxDelayMs?: number;
}

export function createRetryPolicy(options?: RetryPolicyOptions): RetryPolicy {
  const maxRetries = options?.maxRetries ?? 2;
  const baseDelayMs = options?.baseDelayMs ?? 250;
  const maxDelayMs = options?.maxDelayMs ?? 2000;

  return {
    maxRetries,
    baseDelayMs,
    maxDelayMs,
    shouldRetry(error: unknown, attempt: number): boolean {
      if (attempt >= maxRetries) {
        return false;
      }
      if (error instanceof DOMException && error.name === 'AbortError') {
        return false;
      }
      if (isApiError(error)) {
        return error.isRetryable;
      }
      return error instanceof TypeError;
    },
  };
}

export const DEFAULT_RETRY_POLICY: RetryPolicy = createRetryPolicy();
