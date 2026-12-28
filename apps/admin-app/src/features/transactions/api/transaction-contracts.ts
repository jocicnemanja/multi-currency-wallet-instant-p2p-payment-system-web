/**
 * Wire format (snake_case). Enum-like fields are typed as `string` because the
 * server is not trusted; `transactionAdapter.fromDto` validates them.
 */
export interface TransactionDto {
  readonly id: string;
  readonly reference_code: string;
  readonly description: string;
  readonly counterparty_name: string | null;
  readonly amount_minor: number;
  readonly currency: string;
  readonly status: string;
  readonly direction: string;
  readonly category: string;
  readonly occurred_at: string;
  readonly created_at: string;
}

export interface CreateTransactionDto {
  readonly description: string;
  readonly counterparty_name: string | null;
  readonly amount_minor: number;
  readonly currency: string;
  readonly direction: string;
  readonly category: string;
  readonly occurred_at: string;
}

export type UpdateTransactionDto = Partial<CreateTransactionDto>;

export interface UpdateTransactionStatusDto {
  readonly status: string;
}
