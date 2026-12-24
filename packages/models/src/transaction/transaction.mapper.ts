import {
  AppError,
  createMoney,
  isSupportedCurrency,
  type CurrencyCode,
} from '@repo/utils';
import type { TransactionDto, TransactionSummaryDto } from './transaction.dto';
import type { Transaction, TransactionSummary } from './transaction.model';

export class FinanceError extends AppError {
  constructor(message: string, context?: Readonly<Record<string, unknown>>) {
    super(message, { code: 'FINANCE_ERROR', context });
  }
}

export function assertSupportedCurrency(code: string): CurrencyCode {
  if (isSupportedCurrency(code)) {
    return code;
  }
  throw new FinanceError(`Unsupported currency code: ${code}`, { currency: code });
}

export function mapTransactionDto(dto: TransactionDto): Transaction {
  const currency = assertSupportedCurrency(dto.currency);
  return {
    id: dto.id,
    referenceCode: dto.reference_code,
    description: dto.description,
    counterpartyName: dto.counterparty_name,
    amount: createMoney(dto.amount_minor, currency),
    status: dto.status,
    direction: dto.direction,
    category: dto.category,
    occurredAt: dto.occurred_at,
    createdAt: dto.created_at,
  };
}

export function mapTransactionSummaryDto(dto: TransactionSummaryDto): TransactionSummary {
  const currency = assertSupportedCurrency(dto.currency);
  return {
    totalInflow: createMoney(dto.total_inflow_minor, currency),
    totalOutflow: createMoney(dto.total_outflow_minor, currency),
    net: createMoney(dto.net_minor, currency),
    recordCount: dto.record_count,
  };
}
