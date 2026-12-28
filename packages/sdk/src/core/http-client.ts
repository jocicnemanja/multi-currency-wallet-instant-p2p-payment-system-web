import {
  buildSearchParams,
  createNoopLogger,
  sanitizeLogUrl,
  type Logger,
} from '@repo/platform';
import { ApiError, type ApiErrorPayload } from './api-error';
import { DEFAULT_RETRY_POLICY, parseRetryAfterMs, type RetryPolicy } from './retry-policy';

export interface RequestConfig {
  readonly headers?: Readonly<Record<string, string>>;
  readonly params?: Readonly<Record<string, string | number | boolean | undefined | null>>;
  readonly signal?: AbortSignal;
  readonly idempotencyKey?: string;
  readonly requestId?: string;
  readonly skipRetry?: boolean;
}

export interface HttpClientConfig {
  readonly baseUrl: string;
  readonly getAuthToken?: () => string | null;
  readonly retryPolicy?: RetryPolicy;
  readonly logger?: Logger;
  readonly fetchImpl?: typeof fetch;
}

export type RequestInterceptor = (request: Request) => Request | Promise<Request>;
export type ResponseInterceptor = (response: Response) => Response | Promise<Response>;

const SAFE_RETRY_METHODS: ReadonlySet<string> = new Set(['GET', 'HEAD', 'OPTIONS']);

function createFetchRequest(
  url: string,
  init: Omit<RequestInit, 'signal'>,
  signal?: AbortSignal,
): { readonly request: Request; readonly signalFallback: AbortSignal | undefined } {
  if (signal?.aborted) {
    throw new DOMException('The operation was aborted.', 'AbortError');
  }
  if (!signal) {
    return { request: new Request(url, init), signalFallback: undefined };
  }
  try {
    return { request: new Request(url, { ...init, signal }), signalFallback: undefined };
  } catch (error) {
    // Bridges cross-realm AbortSignal instances (e.g. jsdom AbortSignal with Node Undici Request).
    if (error instanceof TypeError) {
      return { request: new Request(url, init), signalFallback: signal };
    }
    throw error;
  }
}

function raceWithAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) {
    return promise;
  }
  if (signal.aborted) {
    return Promise.reject(new DOMException('The operation was aborted.', 'AbortError'));
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      reject(new DOMException('The operation was aborted.', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

function isMethodSafeToRetry(method: string, idempotencyKey?: string): boolean {
  if (SAFE_RETRY_METHODS.has(method.toUpperCase())) {
    return true;
  }
  // Mutating calls are only safe to automatically retry when carrying a deterministic Idempotency-Key.
  return Boolean(idempotencyKey && idempotencyKey.trim().length > 0);
}

function waitForDelay(delayMs: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, delayMs);
    if (signal) {
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(new DOMException('The operation was aborted.', 'AbortError'));
        },
        { once: true },
      );
    }
  });
}

export class HttpClient {
  private readonly baseUrl: string;
  private readonly getAuthToken?: () => string | null;
  private readonly retryPolicy: RetryPolicy;
  private readonly logger: Logger;
  private readonly fetchImpl: typeof fetch;
  private readonly requestInterceptors = new Set<RequestInterceptor>();
  private readonly responseInterceptors = new Set<ResponseInterceptor>();

  constructor(config: HttpClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.getAuthToken = config.getAuthToken;
    this.retryPolicy = config.retryPolicy ?? DEFAULT_RETRY_POLICY;
    this.logger = config.logger ?? createNoopLogger();
    // Browsers reject `fetch` called as a method of another object ("Illegal invocation").
    this.fetchImpl = config.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
  }

  addRequestInterceptor(interceptor: RequestInterceptor): () => void {
    this.requestInterceptors.add(interceptor);
    return () => {
      this.requestInterceptors.delete(interceptor);
    };
  }

  addResponseInterceptor(interceptor: ResponseInterceptor): () => void {
    this.responseInterceptors.add(interceptor);
    return () => {
      this.responseInterceptors.delete(interceptor);
    };
  }

  get<ResponseBody>(path: string, config?: RequestConfig): Promise<ResponseBody> {
    return this.request<ResponseBody>('GET', path, undefined, config);
  }

  post<ResponseBody, RequestBody = unknown>(
    path: string,
    body: RequestBody,
    config?: RequestConfig,
  ): Promise<ResponseBody> {
    return this.request<ResponseBody>('POST', path, body, config);
  }

  put<ResponseBody, RequestBody = unknown>(
    path: string,
    body: RequestBody,
    config?: RequestConfig,
  ): Promise<ResponseBody> {
    return this.request<ResponseBody>('PUT', path, body, config);
  }

  patch<ResponseBody, RequestBody = unknown>(
    path: string,
    body: RequestBody,
    config?: RequestConfig,
  ): Promise<ResponseBody> {
    return this.request<ResponseBody>('PATCH', path, body, config);
  }

  delete<ResponseBody = void>(path: string, config?: RequestConfig): Promise<ResponseBody> {
    return this.request<ResponseBody>('DELETE', path, undefined, config);
  }

  private buildUrl(path: string, params?: RequestConfig['params']): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = `${this.baseUrl}${normalizedPath}`;
    if (!params) {
      return url;
    }
    const query = buildSearchParams(params).toString();
    return query ? `${url}?${query}` : url;
  }

  private async request<ResponseBody>(
    method: string,
    path: string,
    body: unknown,
    config?: RequestConfig,
  ): Promise<ResponseBody> {
    const url = this.buildUrl(path, config?.params);
    const safePath = sanitizeLogUrl(url);
    const requestId = config?.requestId ?? crypto.randomUUID();
    const idempotencyKey = config?.idempotencyKey?.trim() || undefined;
    const canRetryOperation = !config?.skipRetry && isMethodSafeToRetry(method, idempotencyKey);
    const startedAtMs = Date.now();
    let attempt = 0;

    while (true) {
      try {
        const headers = new Headers({
          Accept: 'application/json',
          'X-Request-Id': requestId,
        });
        if (body !== undefined) {
          headers.set('Content-Type', 'application/json');
        }
        const token = this.getAuthToken?.();
        if (token) {
          headers.set('Authorization', `Bearer ${token}`);
        }
        if (!SAFE_RETRY_METHODS.has(method.toUpperCase()) && idempotencyKey) {
          headers.set('Idempotency-Key', idempotencyKey);
        }
        if (config?.headers) {
          for (const [key, value] of Object.entries(config.headers)) {
            headers.set(key, value);
          }
        }

        const { request: initialRequest, signalFallback } = createFetchRequest(
          url,
          {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
          },
          config?.signal,
        );
        let req = initialRequest;

        for (const interceptor of this.requestInterceptors) {
          req = await interceptor(req);
        }

        let response = await raceWithAbort(this.fetchImpl(req), signalFallback);

        for (const interceptor of this.responseInterceptors) {
          response = await interceptor(response);
        }

        if (!response.ok) {
          const payload = await this.parseErrorPayload(response);
          throw new ApiError(payload.message ?? `Request failed with status ${response.status}`, {
            status: response.status,
            errorCode: payload.code ?? `HTTP_${response.status}`,
            fieldErrors: payload.field_errors,
            requestId:
              payload.request_id ?? response.headers.get('X-Request-Id') ?? requestId,
            retryAfterMs: parseRetryAfterMs(response.headers.get('Retry-After')),
            isRetryable: isRetryableStatus(response.status),
          });
        }

        if (response.status === 204) {
          return undefined as ResponseBody;
        }

        return (await response.json()) as ResponseBody;
      } catch (error) {
        const elapsedMs = Date.now() - startedAtMs;
        const shouldRetry =
          canRetryOperation && this.retryPolicy.shouldRetry(error, attempt, elapsedMs);
        if (!shouldRetry) {
          this.logger.error('HTTP request failed', error, {
            method,
            path: safePath,
            attempt,
            requestId,
            idempotencyKey,
            durationMs: elapsedMs,
          });
          throw error;
        }

        const delayMs =
          this.retryPolicy.getDelayMs?.(error, attempt) ??
          Math.min(this.retryPolicy.baseDelayMs * 2 ** attempt, this.retryPolicy.maxDelayMs);

        this.logger.warn('Retrying HTTP request', {
          method,
          path: safePath,
          attempt: attempt + 1,
          requestId,
          idempotencyKey,
          durationMs: elapsedMs,
        });
        await waitForDelay(delayMs, config?.signal);
        attempt += 1;
      }
    }
  }

  private async parseErrorPayload(response: Response): Promise<ApiErrorPayload> {
    try {
      return (await response.json()) as ApiErrorPayload;
    } catch {
      return {};
    }
  }
}
