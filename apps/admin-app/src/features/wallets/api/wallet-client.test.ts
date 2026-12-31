import { createMoney } from '@repo/money';
import { ApiError, HttpClient, createRetryPolicy } from '@repo/sdk';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { CreateWalletInput } from '../model/wallet';
import { WALLET_FIXTURES } from '../testing/wallet-fixtures';
import { resetWalletsStore, walletHandlers } from '../testing/wallet-handlers';
import {
  createWallet,
  exportWallets,
  getWallet,
  listWallets,
  updateWallet,
  updateWalletStatus,
} from './wallet-client';

const server = setupServer(...walletHandlers);
let client: HttpClient;
const ACTIVE_NON_ZERO = WALLET_FIXTURES.find((w) => w.id === 'wlt-1001')!;
const ACTIVE_ZERO = WALLET_FIXTURES.find((w) => w.id === 'wlt-1004')!;
const CLOSED = WALLET_FIXTURES.find((w) => w.id === 'wlt-1005')!;

const INPUT: CreateWalletInput = {
  label: 'EMEA Settlement USD',
  ownerId: 'org-emea-99',
  ownerName: 'EMEA Clearing GmbH',
  accountType: 'MERCHANT',
  dailyLimit: createMoney(2_500_000, 'USD'),
};

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  client = new HttpClient({
    baseUrl: 'http://localhost/api',
    retryPolicy: createRetryPolicy({ maxRetries: 1, baseDelayMs: 1, maxDelayMs: 5, jitter: false }),
  });
});
afterEach(() => {
  server.resetHandlers();
  resetWalletsStore();
});
afterAll(() => server.close());

describe('wallet-client', () => {
  it('lists and exports filtered wallets with account_type wire param only', async () => {
    const seenUrls: URL[] = [];
    server.use(
      http.get('*/v1/wallets', ({ request }) => {
        seenUrls.push(new URL(request.url));
        return undefined;
      }),
      http.get('*/v1/wallets/export', ({ request }) => {
        seenUrls.push(new URL(request.url));
        return undefined;
      }),
    );

    const page = await listWallets(client, {
      page: 0,
      size: 2,
      sort: 'availableBalanceMinor,desc',
      accountType: 'MERCHANT',
    });
    expect(page.content).toHaveLength(2);
    expect(page.content.every((w) => w.accountType === 'MERCHANT')).toBe(true);
    expect(page.content[0]!.availableBalance.amountMinor).toBeGreaterThanOrEqual(
      page.content[1]!.availableBalance.amountMinor,
    );

    const exported = await exportWallets(client, {
      sort: 'availableBalanceMinor,desc',
      accountType: 'MERCHANT',
    });
    expect(exported.length).toBe(page.totalElements);

    expect(seenUrls).toHaveLength(2);
    for (const url of seenUrls) {
      expect(url.searchParams.get('account_type')).toBe('MERCHANT');
      expect(url.searchParams.has('accountType')).toBe(false);
    }
  });

  it('gets a wallet and returns 404 for unknown id', async () => {
    const found = await getWallet(client, ACTIVE_NON_ZERO.id);
    expect(found.walletCode).toBe(ACTIVE_NON_ZERO.wallet_code);

    await expect(getWallet(client, 'wlt-missing')).rejects.toMatchObject({ status: 404 });
  });

  it('enforces create idempotency: blank key rejected, server 400 on missing key, replay, 409 conflict, concurrency, and 503 retry', async () => {
    await expect(createWallet(client, INPUT, '   ')).rejects.toThrow();

    const rawMissing = await fetch('http://localhost/api/v1/wallets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: INPUT.label,
        owner_id: INPUT.ownerId,
        owner_name: INPUT.ownerName,
        account_type: INPUT.accountType,
        currency: 'USD',
        daily_limit_minor: 2_500_000,
      }),
    });
    expect(rawMissing.status).toBe(400);

    const created = await createWallet(client, INPUT, 'create-key-1');
    const replayed = await createWallet(client, INPUT, 'create-key-1');
    expect(created.availableBalance).toEqual(createMoney(0, 'USD'));
    expect(created.reservedBalance).toEqual(createMoney(0, 'USD'));
    expect(created.status).toBe('ACTIVE');
    expect(replayed.id).toBe(created.id);

    await expect(
      createWallet(client, { ...INPUT, dailyLimit: createMoney(9_999_900, 'USD') }, 'create-key-1'),
    ).rejects.toMatchObject({
      status: 409,
      errorCode: 'IDEMPOTENCY_KEY_CONFLICT',
    });

    const [concurrentA, concurrentB] = await Promise.all([
      createWallet(client, INPUT, 'create-concurrent'),
      createWallet(client, INPUT, 'create-concurrent'),
    ]);
    expect(concurrentA.id).toBe(concurrentB.id);

    server.use(
      http.post(
        '*/v1/wallets',
        () => HttpResponse.json({ message: 'Transient outage' }, { status: 503 }),
        { once: true },
      ),
    );
    const retried = await createWallet(client, INPUT, 'create-503');
    const replayAfterRetry = await createWallet(client, INPUT, 'create-503');
    expect(retried.id).toBe(replayAfterRetry.id);
  });

  it('updates whitelisted mutable fields only and rejects editing closed wallets', async () => {
    const updated = await updateWallet(client, ACTIVE_NON_ZERO.id, {
      label: 'Updated Label',
      dailyLimit: createMoney(30_000_000, 'USD'),
    });
    expect(updated.label).toBe('Updated Label');
    expect(updated.dailyLimit).toEqual(createMoney(30_000_000, 'USD'));
    expect(updated.ownerId).toBe(ACTIVE_NON_ZERO.owner_id);
    expect(updated.availableBalance.amountMinor).toBe(ACTIVE_NON_ZERO.available_balance_minor);

    await expect(
      updateWallet(client, CLOSED.id, { label: 'Should Fail' }),
    ).rejects.toMatchObject({
      status: 409,
      errorCode: 'WALLET_CLOSED',
    });
  });

  it('handles status transitions with idempotency replay, conflict, 503 retry, and balance guards', async () => {
    const frozen = await updateWalletStatus(client, ACTIVE_NON_ZERO.id, 'FROZEN', 'status-key-1');
    expect(frozen.status).toBe('FROZEN');

    // Explicit replay returns 200 FROZEN rather than 409 INVALID_STATUS_TRANSITION
    const replayed = await updateWalletStatus(client, ACTIVE_NON_ZERO.id, 'FROZEN', 'status-key-1');
    expect(replayed.status).toBe('FROZEN');
    expect(replayed.id).toBe(ACTIVE_NON_ZERO.id);

    // Same key with different target status returns 409 IDEMPOTENCY_KEY_CONFLICT
    await expect(
      updateWalletStatus(client, ACTIVE_NON_ZERO.id, 'ACTIVE', 'status-key-1'),
    ).rejects.toMatchObject({
      status: 409,
      errorCode: 'IDEMPOTENCY_KEY_CONFLICT',
    });

    // Transient 503 retry with same key succeeds
    server.use(
      http.patch(
        '*/v1/wallets/:id/status',
        () => HttpResponse.json({ message: 'Unavailable' }, { status: 503 }),
        { once: true },
      ),
    );
    const unfrozen = await updateWalletStatus(client, ACTIVE_NON_ZERO.id, 'ACTIVE', 'status-503');
    expect(unfrozen.status).toBe('ACTIVE');

    // Invalid transition rejected
    await expect(
      updateWalletStatus(client, CLOSED.id, 'ACTIVE', 'status-invalid'),
    ).rejects.toMatchObject({
      status: 409,
      errorCode: 'INVALID_STATUS_TRANSITION',
    });

    // Closing non-zero wallet rejected
    await expect(
      updateWalletStatus(client, ACTIVE_NON_ZERO.id, 'CLOSED', 'status-close-nonzero'),
    ).rejects.toMatchObject({
      status: 409,
      errorCode: 'WALLET_BALANCE_NON_ZERO',
    });

    // Closing zero-balance wallet succeeds
    const closed = await updateWalletStatus(client, ACTIVE_ZERO.id, 'CLOSED', 'status-close-zero');
    expect(closed.status).toBe('CLOSED');
  });

  it('exposes field errors from a rejected 422 response', async () => {
    server.use(
      http.post('*/v1/wallets', () =>
        HttpResponse.json(
          { message: 'Invalid wallet', field_errors: { daily_limit_minor: ['Exceeds policy cap'] } },
          { status: 422 },
        ),
      ),
    );

    const error = await createWallet(client, INPUT, 'create-422').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).fieldErrors).toEqual({
      daily_limit_minor: ['Exceeds policy cap'],
    });
  });
});
