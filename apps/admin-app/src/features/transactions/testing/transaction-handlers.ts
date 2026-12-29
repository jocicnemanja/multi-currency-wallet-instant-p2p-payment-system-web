import { buildPageResponse, parseSortParam } from '@repo/sdk';
import { http, HttpResponse } from 'msw';
import type {
  CreateTransactionDto,
  TransactionDto,
  UpdateTransactionDto,
  UpdateTransactionStatusDto,
} from '../api/transaction-contracts';
import {
  getAvailableStatusAction,
  isTransactionSortField,
  isTransactionStatus,
} from '../model/transaction-policy';
import { TRANSACTION_FIXTURES } from './transaction-fixtures';

interface IdempotencyRecord {
  readonly fingerprint: string;
  readonly resultPromise: Promise<TransactionDto>;
}

const COLLECTION = '*/v1/transactions';
const EXPORT = '*/v1/transactions/export';
const ITEM = '*/v1/transactions/:id';

let store: TransactionDto[] = [...TRANSACTION_FIXTURES];
const idempotencyStore = new Map<string, IdempotencyRecord>();

export function resetTransactionsStore(): void {
  store = [...TRANSACTION_FIXTURES];
  idempotencyStore.clear();
}

function fingerprintPayload(payload: CreateTransactionDto): string {
  return JSON.stringify({
    description: payload.description,
    counterparty_name: payload.counterparty_name,
    amount_minor: payload.amount_minor,
    currency: payload.currency,
    direction: payload.direction,
    category: payload.category,
    occurred_at: payload.occurred_at,
  });
}

function compareText(left: string, right: string): number {
  return left.localeCompare(right, 'en', { sensitivity: 'base' });
}

function signedAmount(dto: TransactionDto): number {
  return dto.direction === 'DEBIT' ? -dto.amount_minor : dto.amount_minor;
}

function sortDtos(items: readonly TransactionDto[], rawSort: string | null) {
  const parsed = parseSortParam(rawSort);
  if (!parsed || !isTransactionSortField(parsed.field)) {
    return { items: [...items], sorted: false };
  }
  const field = parsed.field;
  const multiplier = parsed.direction === 'asc' ? 1 : -1;
  const compare = (left: TransactionDto, right: TransactionDto): number => {
    switch (field) {
      case 'amountMinor':
        return signedAmount(left) - signedAmount(right);
      case 'referenceCode':
        return compareText(left.reference_code, right.reference_code);
      case 'counterpartyName':
        return compareText(left.counterparty_name ?? '', right.counterparty_name ?? '');
      case 'description':
        return compareText(left.description, right.description);
      case 'category':
        return compareText(left.category, right.category);
      case 'status':
        return compareText(left.status, right.status);
      case 'occurredAt':
        return compareText(left.occurred_at, right.occurred_at);
    }
  };
  return { items: [...items].sort((a, b) => compare(a, b) * multiplier), sorted: true };
}

function matchesFilters(dto: TransactionDto, params: URLSearchParams): boolean {
  for (const key of ['status', 'direction', 'category', 'currency'] as const) {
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
    `${dto.reference_code} ${dto.description} ${dto.counterparty_name ?? ''} ${dto.category}`.toLowerCase();
  return haystack.includes(search);
}

function notFound(id: string) {
  return HttpResponse.json(
    { code: 'TRANSACTION_NOT_FOUND', message: `Transaction ${id} was not found.` },
    { status: 404 },
  );
}

export const transactionHandlers = [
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
    const body = (await request.json()) as CreateTransactionDto;
    const idempotencyKey = request.headers.get('Idempotency-Key')?.trim();
    const scopedKey = idempotencyKey ? `transactions.create:${idempotencyKey}` : undefined;
    const incomingFingerprint = fingerprintPayload(body);

    if (scopedKey) {
      const existing = idempotencyStore.get(scopedKey);
      if (existing) {
        if (existing.fingerprint !== incomingFingerprint) {
          return HttpResponse.json(
            {
              code: 'IDEMPOTENCY_KEY_CONFLICT',
              message: 'Idempotency-Key was already used with different request parameters.',
            },
            { status: 409 },
          );
        }
        const replayed = await existing.resultPromise;
        return HttpResponse.json(replayed, { status: 201 });
      }
    }

    const executeCreate = async (): Promise<TransactionDto> => {
      const now = new Date().toISOString();
      const created: TransactionDto = {
        ...body,
        id: `tx_${crypto.randomUUID().slice(0, 8)}`,
        reference_code: `REF-${Date.now().toString().slice(-6)}`,
        status: 'PENDING',
        created_at: now,
      };
      store = [created, ...store];
      return created;
    };

    const resultPromise = executeCreate();
    if (scopedKey) {
      idempotencyStore.set(scopedKey, {
        fingerprint: incomingFingerprint,
        resultPromise,
      });
    }

    const created = await resultPromise;
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch(ITEM, async ({ params, request }) => {
    const id = String(params.id);
    const existing = store.find((dto) => dto.id === id);
    if (!existing) {
      return notFound(id);
    }
    const body = (await request.json()) as UpdateTransactionDto;
    const updated: TransactionDto = { ...existing, ...body };
    store = store.map((dto) => (dto.id === id ? updated : dto));
    return HttpResponse.json(updated);
  }),

  http.patch(`${ITEM}/status`, async ({ params, request }) => {
    const id = String(params.id);
    const existing = store.find((dto) => dto.id === id);
    if (!existing) {
      return notFound(id);
    }
    const { status } = (await request.json()) as UpdateTransactionStatusDto;
    const action = isTransactionStatus(existing.status)
      ? getAvailableStatusAction(existing.status)
      : null;
    if (action?.nextStatus !== status) {
      return HttpResponse.json(
        {
          code: 'INVALID_STATUS_TRANSITION',
          message: `Invalid status transition from ${existing.status} to ${status}.`,
        },
        { status: 409 },
      );
    }
    const updated: TransactionDto = { ...existing, status };
    store = store.map((dto) => (dto.id === id ? updated : dto));
    return HttpResponse.json(updated);
  }),

  http.delete(ITEM, ({ params }) => {
    const id = String(params.id);
    if (!store.some((dto) => dto.id === id)) {
      return notFound(id);
    }
    store = store.filter((dto) => dto.id !== id);
    return new HttpResponse(null, { status: 204 });
  }),
];
