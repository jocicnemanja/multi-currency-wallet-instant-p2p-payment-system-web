import { buildPageResponse, parseSortParam } from '@repo/sdk';
import { http, HttpResponse } from 'msw';
import type {
  CreateWalletDto,
  UpdateWalletDto,
  UpdateWalletStatusDto,
  WalletDto,
} from '../api/wallet-contracts';
import {
  isValidWalletStatusTransition,
  isWalletSortField,
  isWalletStatus,
} from '../model/wallet-policy';
import { WALLET_FIXTURES } from './wallet-fixtures';

interface IdempotencyRecord {
  readonly fingerprint: string;
  readonly resultPromise: Promise<WalletDto>;
}

const COLLECTION = '*/v1/wallets';
const EXPORT = '*/v1/wallets/export';
const ITEM = '*/v1/wallets/:id';

let store: WalletDto[] = [...WALLET_FIXTURES];
let nextSequence = WALLET_FIXTURES.length + 1;
const idempotencyStore = new Map<string, IdempotencyRecord>();

export function resetWalletsStore(): void {
  store = [...WALLET_FIXTURES];
  nextSequence = WALLET_FIXTURES.length + 1;
  idempotencyStore.clear();
}

function fingerprintCreatePayload(payload: CreateWalletDto): string {
  return JSON.stringify({
    label: payload.label,
    owner_id: payload.owner_id,
    owner_name: payload.owner_name,
    account_type: payload.account_type,
    currency: payload.currency,
    daily_limit_minor: payload.daily_limit_minor,
  });
}

function fingerprintStatusPayload(id: string, payload: UpdateWalletStatusDto): string {
  return JSON.stringify({ id, status: payload.status });
}

function compareText(left: string, right: string): number {
  return left.localeCompare(right, 'en', { sensitivity: 'base' });
}

function sortDtos(items: readonly WalletDto[], rawSort: string | null) {
  const parsed = parseSortParam(rawSort);
  if (!parsed || !isWalletSortField(parsed.field)) {
    return { items: [...items], sorted: false };
  }
  const field = parsed.field;
  const multiplier = parsed.direction === 'asc' ? 1 : -1;
  const compare = (left: WalletDto, right: WalletDto): number => {
    switch (field) {
      case 'availableBalanceMinor':
        return left.available_balance_minor - right.available_balance_minor;
      case 'reservedBalanceMinor':
        return left.reserved_balance_minor - right.reserved_balance_minor;
      case 'walletCode':
        return compareText(left.wallet_code, right.wallet_code);
      case 'ownerName':
        return compareText(left.owner_name, right.owner_name);
      case 'accountType':
        return compareText(left.account_type, right.account_type);
      case 'status':
        return compareText(left.status, right.status);
      case 'updatedAt':
        return compareText(left.updated_at, right.updated_at);
    }
  };
  return { items: [...items].sort((a, b) => compare(a, b) * multiplier), sorted: true };
}

function matchesFilters(dto: WalletDto, params: URLSearchParams): boolean {
  for (const key of ['status', 'account_type', 'currency'] as const) {
    const expected = params.get(key);
    if (expected && dto[key] !== expected) {
      return false;
    }
  }
  const search = params.get('search')?.trim().toLowerCase();
  if (!search) {
    return true;
  }
  const haystack =
    `${dto.wallet_code} ${dto.label} ${dto.owner_name} ${dto.owner_id} ${dto.currency}`.toLowerCase();
  return haystack.includes(search);
}

function notFound(id: string) {
  return HttpResponse.json(
    { code: 'WALLET_NOT_FOUND', message: `Wallet ${id} was not found.` },
    { status: 404 },
  );
}

function missingIdempotencyKey() {
  return HttpResponse.json(
    {
      code: 'MISSING_IDEMPOTENCY_KEY',
      message: 'Idempotency-Key header is required for this operation.',
    },
    { status: 400 },
  );
}

function idempotencyConflict() {
  return HttpResponse.json(
    {
      code: 'IDEMPOTENCY_KEY_CONFLICT',
      message: 'Idempotency-Key was already used with different request parameters.',
    },
    { status: 409 },
  );
}

export const walletHandlers = [
  http.get(COLLECTION, ({ request }) => {
    const params = new URL(request.url).searchParams;
    const page = Math.max(0, Number.parseInt(params.get('page') ?? '0', 10) || 0);
    const size = Math.max(1, Number.parseInt(params.get('size') ?? '10', 10) || 10);
    const { items, sorted } = sortDtos(
      store.filter((dto) => matchesFilters(dto, params)),
      params.get('sort'),
    );
    return HttpResponse.json(buildPageResponse({ items, page, size, sorted }));
  }),

  http.get(EXPORT, ({ request }) => {
    const params = new URL(request.url).searchParams;
    const { items } = sortDtos(
      store.filter((dto) => matchesFilters(dto, params)),
      params.get('sort'),
    );
    return HttpResponse.json(items);
  }),

  http.get(ITEM, ({ params }) => {
    const id = String(params.id);
    const found = store.find((dto) => dto.id === id);
    return found ? HttpResponse.json(found) : notFound(id);
  }),

  http.post(COLLECTION, async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key')?.trim();
    if (!idempotencyKey) {
      return missingIdempotencyKey();
    }

    const body = (await request.json()) as CreateWalletDto;
    const scopedKey = `wallets.create:${idempotencyKey}`;
    const incomingFingerprint = fingerprintCreatePayload(body);

    const existing = idempotencyStore.get(scopedKey);
    if (existing) {
      if (existing.fingerprint !== incomingFingerprint) {
        return idempotencyConflict();
      }
      const replayed = await existing.resultPromise;
      return HttpResponse.json(replayed, { status: 201 });
    }

    const executeCreate = async (): Promise<WalletDto> => {
      const now = new Date().toISOString();
      const seq = String(nextSequence).padStart(4, '0');
      nextSequence += 1;
      const created: WalletDto = {
        id: `wlt-${crypto.randomUUID().slice(0, 8)}`,
        wallet_code: `WLT-2026-${seq}`,
        label: body.label,
        owner_id: body.owner_id,
        owner_name: body.owner_name,
        account_type: body.account_type,
        currency: body.currency,
        available_balance_minor: 0,
        reserved_balance_minor: 0,
        daily_limit_minor: body.daily_limit_minor,
        status: 'ACTIVE',
        created_at: now,
        updated_at: now,
      };
      store = [created, ...store];
      return created;
    };

    const resultPromise = executeCreate();
    idempotencyStore.set(scopedKey, {
      fingerprint: incomingFingerprint,
      resultPromise,
    });

    const created = await resultPromise;
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch(ITEM, async ({ params, request }) => {
    const id = String(params.id);
    const existing = store.find((dto) => dto.id === id);
    if (!existing) {
      return notFound(id);
    }
    if (existing.status === 'CLOSED') {
      return HttpResponse.json(
        {
          code: 'WALLET_CLOSED',
          message: 'Closed wallets cannot be edited.',
        },
        { status: 409 },
      );
    }

    const body = (await request.json()) as UpdateWalletDto;
    const updated: WalletDto = {
      ...existing,
      ...(body.label !== undefined ? { label: body.label } : {}),
      ...(body.owner_name !== undefined ? { owner_name: body.owner_name } : {}),
      ...(body.account_type !== undefined ? { account_type: body.account_type } : {}),
      ...(body.daily_limit_minor !== undefined
        ? { daily_limit_minor: body.daily_limit_minor }
        : {}),
      updated_at: new Date().toISOString(),
    };
    store = store.map((dto) => (dto.id === id ? updated : dto));
    return HttpResponse.json(updated);
  }),

  http.patch(`${ITEM}/status`, async ({ params, request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key')?.trim();
    if (!idempotencyKey) {
      return missingIdempotencyKey();
    }

    const id = String(params.id);
    const body = (await request.json()) as UpdateWalletStatusDto;
    const scopedKey = `wallets.status:${id}:${idempotencyKey}`;
    const incomingFingerprint = fingerprintStatusPayload(id, body);

    // Check idempotency store BEFORE state-machine or balance guards so replays always succeed.
    const existingRecord = idempotencyStore.get(scopedKey);
    if (existingRecord) {
      if (existingRecord.fingerprint !== incomingFingerprint) {
        return idempotencyConflict();
      }
      const replayed = await existingRecord.resultPromise;
      return HttpResponse.json(replayed, { status: 200 });
    }

    const existing = store.find((dto) => dto.id === id);
    if (!existing) {
      return notFound(id);
    }

    const targetStatus = body.status;
    if (
      !isWalletStatus(existing.status) ||
      !isWalletStatus(targetStatus) ||
      !isValidWalletStatusTransition(existing.status, targetStatus)
    ) {
      return HttpResponse.json(
        {
          code: 'INVALID_STATUS_TRANSITION',
          message: `Invalid status transition from ${existing.status} to ${targetStatus}.`,
        },
        { status: 409 },
      );
    }

    if (
      targetStatus === 'CLOSED' &&
      (existing.available_balance_minor !== 0 || existing.reserved_balance_minor !== 0)
    ) {
      return HttpResponse.json(
        {
          code: 'WALLET_BALANCE_NON_ZERO',
          message: 'Wallet balances must be zero before closing.',
        },
        { status: 409 },
      );
    }

    const executeStatusChange = async (): Promise<WalletDto> => {
      const updated: WalletDto = {
        ...existing,
        status: targetStatus,
        updated_at: new Date().toISOString(),
      };
      store = store.map((dto) => (dto.id === id ? updated : dto));
      return updated;
    };

    const resultPromise = executeStatusChange();
    idempotencyStore.set(scopedKey, {
      fingerprint: incomingFingerprint,
      resultPromise,
    });

    const updated = await resultPromise;
    return HttpResponse.json(updated, { status: 200 });
  }),
];
