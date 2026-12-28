export {
  ApiError,
  isApiError,
  type ApiErrorOptions,
  type ApiErrorPayload,
  type FieldErrorMap,
} from './core/api-error';

export {
  DEFAULT_RETRY_POLICY,
  createRetryPolicy,
  parseRetryAfterMs,
  type RetryPolicy,
  type RetryPolicyOptions,
} from './core/retry-policy';

export {
  HttpClient,
  type HttpClientConfig,
  type RequestConfig,
  type RequestInterceptor,
  type ResponseInterceptor,
} from './core/http-client';

export {
  assertIdempotencyKey,
  type IdempotentRequestOptions,
  type OptionalIdempotentRequestOptions,
  type SdkRequestOptions,
} from './core/idempotency';

export {
  buildPageResponse,
  formatSortParam,
  mapPageResponse,
  parseSortParam,
  type BuildPageResponseInput,
  type PageRequest,
  type PageResponse,
  type PageSort,
  type Pageable,
  type SortDirection,
  type SortState,
} from './core/pagination';

export type { DtoMapper } from './core/mapper';

export {
  ApiClientProvider,
  useApiClient,
  type ApiClientProviderProps,
} from './api-client-provider';
