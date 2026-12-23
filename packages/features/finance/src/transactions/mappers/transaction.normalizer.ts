import {
  AppError,
  CURRENCY_EXPONENTS,
  createMoney,
  formatMinorToMajorString,
  normalizeCollection,
  parseMajorToMinor,
  type CurrencyCode,
} from '@repo/utils';
import type { TransactionFormValues } from '../schemas/transaction-form.schema';
import type {
  CreateTransactionRequest,
  ListTransactionsResponse,
  TransactionDirectionDto,
  TransactionDto,
  TransactionStatusDto,
  UpdateTransactionRequest,
} from '../types/transaction.dto';
import type {
  Transaction,
  TransactionDirection,
  TransactionStatus,
  TransactionsPageResult,
} from '../types/transaction.model';

export class FinanceError extends AppError {
  constructor(message: string, context?: Readonly<Record<string, unknown>>) {
    super(message, { code: 'FINANCE_ERROR', context });
  }
}

const STATUS_MAP: Readonly<Record<TransactionStatusDto, TransactionStatus>> = {
  PENDING: 'pending',
  POSTED: 'posted',
  FAILED: 'failed',
  REVERSED: 'reversed',
};

const DIRECTION_MAP: Readonly<Record<TransactionDirectionDto, TransactionDirection>> = {
  DEBIT: 'debit',
  CREDIT: 'credit',
};

const REVERSE_DIRECTION_MAP: Readonly<Record<TransactionDirection, TransactionDirectionDto>> = {
  debit: 'DEBIT',
  credit: 'CREDIT',
};

function assertCurrencyCode(code: string): CurrencyCode {
  if (code in CURRENCY_EXPONENTS) {
    return code as CurrencyCode;
  }
  throw new FinanceError(`Unsupported currency code: ${code}`, { currency: code });
}

export function normalizeTransaction(dto: TransactionDto): Transaction {
  const currency = assertCurrencyCode(dto.currency);
  return {
    id: dto.id,
    referenceCode: dto.reference_code,
    description: dto.description,
    counterpartyName: dto.counterparty_name,
    amount: createMoney(dto.amount_minor, currency),
    status: STATUS_MAP[dto.status],
    direction: DIRECTION_MAP[dto.direction],
    category: dto.category,
    occurredAt: dto.occurred_at,
    createdAt: dto.created_at,
  };
}

export function normalizeTransactionsResponse(
  response: ListTransactionsResponse,
): TransactionsPageResult {
  const summaryCurrency = assertCurrencyCode(response.summary.currency);
  const items = response.items.map(normalizeTransaction);

  return {
    collection: normalizeCollection(items),
    totalCount: response.total_count,
    page: response.page,
    pageSize: response.page_size,
    summary: {
      totalInflow: createMoney(response.summary.total_inflow_minor, summaryCurrency),
      totalOutflow: createMoney(response.summary.total_outflow_minor, summaryCurrency),
      net: createMoney(response.summary.net_minor, summaryCurrency),
      recordCount: response.summary.record_count,
    },
  };
}

export function toCreateTransactionRequest(values: TransactionFormValues): CreateTransactionRequest {
  const money = parseMajorToMinor(values.amount, values.currency);
  return {
    description: values.description.trim(),
    counterparty_name: values.counterpartyName?.trim() || null,
    amount_minor: money.amountMinor,
    currency: money.currency,
    direction: REVERSE_DIRECTION_MAP[values.direction],
    category: values.category.trim(),
    occurred_at: values.occurredAt,
  };
}

export function toUpdateTransactionRequest(values: TransactionFormValues): UpdateTransactionRequest {
  return toCreateTransactionRequest(values);
}

export function toTransactionFormValues(transaction: Transaction): TransactionFormValues {
  return {
    description: transaction.description,
    counterpartyName: transaction.counterpartyName ?? '',
    amount: formatMinorToMajorString(transaction.amount),
    currency: transaction.amount.currency,
    direction: transaction.direction,
    category: transaction.category,
    occurredAt: transaction.occurredAt,
  };
}
