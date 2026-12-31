/**
 * Wire format (snake_case). Enum-like and currency fields are typed as `string`
 * because the server payload is untrusted; `walletAdapter.fromDto` validates them.
 */
export interface WalletDto {
  readonly id: string;
  readonly wallet_code: string;
  readonly label: string;
  readonly owner_id: string;
  readonly owner_name: string;
  readonly account_type: string;
  readonly currency: string;
  readonly available_balance_minor: number;
  readonly reserved_balance_minor: number;
  readonly daily_limit_minor: number;
  readonly status: string;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface CreateWalletDto {
  readonly label: string;
  readonly owner_id: string;
  readonly owner_name: string;
  readonly account_type: string;
  readonly currency: string;
  readonly daily_limit_minor: number;
}

export interface UpdateWalletDto {
  readonly label?: string;
  readonly owner_name?: string;
  readonly account_type?: string;
  readonly daily_limit_minor?: number;
}

export interface UpdateWalletStatusDto {
  readonly status: string;
}
