export type TransactionStatusDto = 'PENDING' | 'POSTED' | 'FAILED' | 'REVERSED';
export type TransactionDirectionDto = 'DEBIT' | 'CREDIT';

export interface TransactionDto {
  readonly id: string;
  readonly reference_code: string;
  readonly description: string;
  readonly counterparty_name: string | null;
  readonly amount_minor: number;
  readonly currency: string;
  readonly status: TransactionStatusDto;
  readonly direction: TransactionDirectionDto;
  readonly category: string;
  readonly occurred_at: string;
  readonly created_at: string;
}

export interface TransactionSummaryDto {
  readonly total_inflow_minor: number;
  readonly total_outflow_minor: number;
  readonly net_minor: number;
  readonly currency: string;
  readonly record_count: number;
}

export interface ListTransactionsResponse {
  readonly items: readonly TransactionDto[];
  readonly total_count: number;
  readonly page: number;
  readonly page_size: number;
  readonly summary: TransactionSummaryDto;
}

export interface CreateTransactionRequest {
  readonly description: string;
  readonly counterparty_name: string | null;
  readonly amount_minor: number;
  readonly currency: string;
  readonly direction: TransactionDirectionDto;
  readonly category: string;
  readonly occurred_at: string;
}

export type UpdateTransactionRequest = Partial<CreateTransactionRequest>;
