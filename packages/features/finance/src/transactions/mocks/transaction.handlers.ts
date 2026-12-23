import { http, HttpResponse } from 'msw';
import type {
  CreateTransactionRequest,
  ListTransactionsResponse,
  TransactionDto,
  UpdateTransactionRequest,
} from '../types/transaction.dto';
import { TRANSACTION_FIXTURES } from './transaction.fixtures';

let transactionsStore: TransactionDto[] = [...TRANSACTION_FIXTURES];

export function resetTransactionsStore(): void {
  transactionsStore = [...TRANSACTION_FIXTURES];
}

function sortTransactions(
  items: readonly TransactionDto[],
  sortField: string | null,
  sortDirection: string | null,
): TransactionDto[] {
  if (!sortField) {
    return [...items];
  }
  const direction = sortDirection === 'asc' ? 1 : -1;
  return [...items].sort((left, right) => {
    switch (sortField) {
      case 'amountMinor':
        return (left.amount_minor - right.amount_minor) * direction;
      case 'description':
        return left.description.localeCompare(right.description) * direction;
      case 'status':
        return left.status.localeCompare(right.status) * direction;
      case 'occurredAt':
      default:
        return left.occurred_at.localeCompare(right.occurred_at) * direction;
    }
  });
}

export const financeMswHandlers = [
  http.get('*/api/transactions', ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase() ?? '';
    const status = url.searchParams.get('status');
    const direction = url.searchParams.get('direction');
    const sortField = url.searchParams.get('sort_field');
    const sortDirection = url.searchParams.get('sort_direction');
    const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10));
    const pageSize = Math.max(1, Number.parseInt(url.searchParams.get('page_size') ?? '25', 10));

    const filtered = transactionsStore.filter((item) => {
      if (status && item.status !== status) {
        return false;
      }
      if (direction && item.direction !== direction) {
        return false;
      }
      if (search) {
        const haystack = `${item.description} ${item.reference_code} ${item.counterparty_name ?? ''}`.toLowerCase();
        if (!haystack.includes(search)) {
          return false;
        }
      }
      return true;
    });

    const sorted = sortTransactions(filtered, sortField, sortDirection);

    const totalInflowMinor = sorted
      .filter((item) => item.direction === 'CREDIT')
      .reduce((acc, item) => acc + item.amount_minor, 0);
    const totalOutflowMinor = sorted
      .filter((item) => item.direction === 'DEBIT')
      .reduce((acc, item) => acc + item.amount_minor, 0);

    const start = (page - 1) * pageSize;
    const pagedItems = sorted.slice(start, start + pageSize);

    const payload: ListTransactionsResponse = {
      items: pagedItems,
      total_count: filtered.length,
      page,
      page_size: pageSize,
      summary: {
        total_inflow_minor: totalInflowMinor,
        total_outflow_minor: totalOutflowMinor,
        net_minor: totalInflowMinor - totalOutflowMinor,
        currency: 'USD',
        record_count: filtered.length,
      },
    };

    return HttpResponse.json(payload);
  }),

  http.post('*/api/transactions', async ({ request }) => {
    const body = (await request.json()) as CreateTransactionRequest;
    const created: TransactionDto = {
      id: `tx_${Date.now()}`,
      reference_code: `REF-${Date.now().toString().slice(-6)}`,
      description: body.description,
      counterparty_name: body.counterparty_name,
      amount_minor: body.amount_minor,
      currency: body.currency,
      status: 'PENDING',
      direction: body.direction,
      category: body.category,
      occurred_at: body.occurred_at,
      created_at: new Date().toISOString(),
    };
    transactionsStore = [created, ...transactionsStore];
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch('*/api/transactions/:id', async ({ params, request }) => {
    const body = (await request.json()) as UpdateTransactionRequest;
    const existing = transactionsStore.find((item) => item.id === params.id);
    if (!existing) {
      return HttpResponse.json({ message: 'Transaction not found' }, { status: 404 });
    }
    const updated: TransactionDto = { ...existing, ...body };
    transactionsStore = transactionsStore.map((item) => (item.id === params.id ? updated : item));
    return HttpResponse.json(updated);
  }),

  http.delete('*/api/transactions/:id', ({ params }) => {
    transactionsStore = transactionsStore.filter((item) => item.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),
];
