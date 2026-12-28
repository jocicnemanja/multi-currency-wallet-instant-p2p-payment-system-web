import { isApiError } from './api-error';

export interface RetryPolicy {
  readonly maxRetries: number;
  readonly baseDelayMs: number;
  readonly maxDelayMs: number;
  readonly maxElapsedMs: number;
  shouldRetry(error: unknown, attempt: number, elapsedMs?: number): boolean;
  getDelayMs?(error: unknown, attempt: number): number;
}

export interface RetryPolicyOptions {
  readonly maxRetries?: number;
  readonly baseDelayMs?: number;
  readonly maxDelayMs?: number;
  readonly maxElapsedMs?: number;
  readonly jitter?: boolean;
  readonly random?: () => number;
}

export function parseRetryAfterMs(headerValue: string | null, nowMs = Date.now()): number | undefined {
  if (!headerValue) {
    return undefined;
  }
  const trimmed = headerValue.trim();
  if (/^\d+$/.test(trimmed)) {
    return Number.parseInt(trimmed, 10) * 1000;
  }
  const parsedDate = Date.parse(trimmed);
  if (!Number.isNaN(parsedDate)) {
    return Math.max(0, parsedDate - nowMs);
  }
  return undefined;
}

export function createRetryPolicy(options?: RetryPolicyOptions): RetryPolicy {
  const maxRetries = options?.maxRetries ?? 2;
  const baseDelayMs = options?.baseDelayMs ?? 250;
  const maxDelayMs = options?.maxDelayMs ?? 2000;
  const maxElapsedMs = options?.maxElapsedMs ?? 10_000;
  const jitter = options?.jitter ?? true;
  const random = options?.random ?? Math.random;

  return {
    maxRetries,
    baseDelayMs,
    maxDelayMs,
    maxElapsedMs,
    shouldRetry(error: unknown, attempt: number, elapsedMs = 0): boolean {
      if (attempt >= maxRetries || elapsedMs >= maxElapsedMs) {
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
    getDelayMs(error: unknown, attempt: number): number {
      if (isApiError(error) && error.retryAfterMs !== undefined) {
        return Math.min(error.retryAfterMs, maxDelayMs);
      }
      const exponential = Math.min(baseDelayMs * 2 ** attempt, maxDelayMs);
      if (!jitter) {
        return exponential;
      }
      // Full-range bounded jitter between 50% and 100% of exponential cap to avoid retry storms.
      const factor = 0.5 + 0.5 * random();
      return Math.round(exponential * factor);
    },
  };
}

export const DEFAULT_RETRY_POLICY: RetryPolicy = createRetryPolicy();
