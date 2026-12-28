import { describe, expect, it, vi } from 'vitest';
import { ApiError } from './api-error';
import { HttpClient } from './http-client';
import { createRetryPolicy } from './retry-policy';

describe('HttpClient (idempotency-safe transport)', () => {
  it('attaches X-Request-Id and Idempotency-Key headers on mutating requests', async () => {
    const fetchMock = vi.fn<typeof fetch>(
      async () => new Response(JSON.stringify({ ok: true }), { status: 201 }),
    );
    const client = new HttpClient({ baseUrl: 'https://api.example.com', fetchImpl: fetchMock });

    await client.post('/v1/transactions', { amount_minor: 100 }, { idempotencyKey: 'key-123' });

    const sentRequest = fetchMock.mock.calls[0]?.[0] as Request;
    expect(sentRequest.headers.get('Idempotency-Key')).toBe('key-123');
    expect(sentRequest.headers.get('X-Request-Id')).toBeTruthy();
  });

  it('calls the default fetch with the global receiver browsers require', async () => {
    const receivers: unknown[] = [];
    vi.stubGlobal('fetch', async function (this: unknown) {
      receivers.push(this);
      return new Response(JSON.stringify({ ok: true }));
    });
    try {
      await new HttpClient({ baseUrl: 'https://api.example.com' }).get('/health');
    } finally {
      vi.unstubAllGlobals();
    }
    expect(receivers[0] === globalThis).toBe(true);
  });

  it('retries safe GET 5xx/429 responses (honoring Retry-After) and never retries 400 validation errors', async () => {
    const retryPolicy = createRetryPolicy({
      maxRetries: 2,
      baseDelayMs: 1,
      maxDelayMs: 5,
      jitter: false,
    });

    const serverErrorFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('{}', { status: 503, headers: { 'Retry-After': '0' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const client5xx = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchImpl: serverErrorFetch,
      retryPolicy,
    });

    await expect(client5xx.get('/health')).resolves.toEqual({ ok: true });
    expect(serverErrorFetch).toHaveBeenCalledTimes(2);

    const validationFetch = vi.fn<typeof fetch>(
      async () =>
        new Response(
          JSON.stringify({
            message: 'Invalid payload',
            code: 'VALIDATION_ERROR',
            field_errors: { amount: ['Must be positive'] },
          }),
          { status: 400 },
        ),
    );

    const client4xx = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchImpl: validationFetch,
      retryPolicy,
    });

    await expect(
      client4xx.post('/v1/transactions', {}, { idempotencyKey: 'idem-400' }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(validationFetch).toHaveBeenCalledTimes(1);
  });

  it('refuses to auto-retry non-idempotent POST/PATCH mutations when Idempotency-Key is absent', async () => {
    const retryPolicy = createRetryPolicy({
      maxRetries: 2,
      baseDelayMs: 1,
      maxDelayMs: 5,
      jitter: false,
    });
    const unsafePostFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('{}', { status: 503 }));

    const client = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchImpl: unsafePostFetch,
      retryPolicy,
    });

    await expect(client.post('/v1/transactions', { amount_minor: 500 })).rejects.toMatchObject({
      status: 503,
    });
    expect(unsafePostFetch).toHaveBeenCalledTimes(1);
  });

  it('retries mutating POST after network timeout/503 ONLY with the exact same Idempotency-Key and X-Request-Id', async () => {
    const retryPolicy = createRetryPolicy({
      maxRetries: 2,
      baseDelayMs: 1,
      maxDelayMs: 5,
      jitter: false,
    });
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('Network timeout'))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'tx_1' }), { status: 201 }));

    const client = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchImpl: fetchMock,
      retryPolicy,
    });

    const result = await client.post<{ id: string }>(
      '/v1/transactions',
      { amount_minor: 500 },
      { idempotencyKey: 'idem-same-key' },
    );

    expect(result).toEqual({ id: 'tx_1' });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const firstReq = fetchMock.mock.calls[0]?.[0] as Request;
    const secondReq = fetchMock.mock.calls[1]?.[0] as Request;
    expect(firstReq.headers.get('Idempotency-Key')).toBe('idem-same-key');
    expect(secondReq.headers.get('Idempotency-Key')).toBe('idem-same-key');
    expect(firstReq.headers.get('X-Request-Id')).toBe(secondReq.headers.get('X-Request-Id'));
  });
});
