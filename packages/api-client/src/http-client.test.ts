import { describe, expect, it, vi } from 'vitest';
import { ApiError } from './api-error';
import { HttpClient } from './http-client';
import { createRetryPolicy } from './retry-policy';

describe('HttpClient', () => {
  it('attaches Idempotency-Key header on POST requests', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify({ ok: true }), { status: 201 }),
    );
    const client = new HttpClient({ baseUrl: 'https://api.example.com', fetchImpl: fetchMock });

    await client.post('/transactions', { amount_minor: 100 }, { idempotencyKey: 'key-123' });

    const sentRequest = fetchMock.mock.calls[0]?.[0] as Request;
    expect(sentRequest.headers.get('Idempotency-Key')).toBe('key-123');
  });

  it('retries 5xx responses and never retries 400 validation errors', async () => {
    const retryPolicy = createRetryPolicy({ maxRetries: 2, baseDelayMs: 1, maxDelayMs: 5 });

    const serverErrorFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('{}', { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const client5xx = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchImpl: serverErrorFetch,
      retryPolicy,
    });

    await expect(client5xx.get('/health')).resolves.toEqual({ ok: true });
    expect(serverErrorFetch).toHaveBeenCalledTimes(2);

    const validationFetch = vi.fn<typeof fetch>(async () =>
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

    await expect(client4xx.post('/transactions', {})).rejects.toBeInstanceOf(ApiError);
    expect(validationFetch).toHaveBeenCalledTimes(1);
  });
});
