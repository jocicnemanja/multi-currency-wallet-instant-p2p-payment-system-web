import { AppError } from '@repo/platform';

export interface SdkRequestOptions {
  readonly signal?: AbortSignal;
}

export interface IdempotentRequestOptions extends SdkRequestOptions {
  readonly idempotencyKey: string;
}

export interface OptionalIdempotentRequestOptions extends SdkRequestOptions {
  readonly idempotencyKey?: string;
}

export function assertIdempotencyKey(idempotencyKey: string, operation: string): string {
  const trimmed = idempotencyKey.trim();
  if (!trimmed) {
    throw new AppError(`${operation} requires a non-empty idempotencyKey`, {
      code: 'VALIDATION_ERROR',
      context: { operation },
    });
  }
  return trimmed;
}
