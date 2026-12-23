import { AppError } from '@repo/utils';

export type FieldErrorMap = Readonly<Record<string, readonly string[]>>;

export interface ApiErrorOptions {
  readonly status: number;
  readonly errorCode: string;
  readonly fieldErrors?: FieldErrorMap;
  readonly requestId?: string;
  readonly isRetryable: boolean;
  readonly cause?: unknown;
}

export class ApiError extends AppError {
  readonly status: number;
  readonly errorCode: string;
  readonly fieldErrors?: FieldErrorMap;
  readonly requestId?: string;
  readonly isRetryable: boolean;

  constructor(message: string, options: ApiErrorOptions) {
    super(message, {
      code: 'API_ERROR',
      cause: options.cause,
      context: {
        status: options.status,
        errorCode: options.errorCode,
        requestId: options.requestId,
      },
    });
    this.status = options.status;
    this.errorCode = options.errorCode;
    this.fieldErrors = options.fieldErrors;
    this.requestId = options.requestId;
    this.isRetryable = options.isRetryable;
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}
