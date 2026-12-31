import { createMoney, isSupportedCurrency, type CurrencyCode } from '@repo/money';
import { AppError } from '@repo/platform';
import { formatSortParam, type DtoMapper } from '@repo/sdk';
import type { TableQueryParams } from '@repo/ui';
import type {
  CreateWalletInput,
  UpdateWalletInput,
  Wallet,
  WalletExportQuery,
  WalletFilterCriteria,
  WalletListQuery,
  WalletSortField,
} from '../model/wallet';
import {
  getWalletTotalBalance,
  isWalletAccountType,
  isWalletSortField,
  isWalletStatus,
} from '../model/wallet-policy';
import type { CreateWalletDto, UpdateWalletDto, WalletDto } from './wallet-contracts';

function parseRequiredString(value: unknown, field: string): string {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value;
  }
  throw new AppError(`Missing or empty ${field} received from API`, {
    code: 'VALIDATION_ERROR',
    context: { field },
  });
}

function parseIsoTimestamp(value: unknown, field: string): string {
  if (typeof value === 'string' && value.trim().length > 0 && !Number.isNaN(Date.parse(value))) {
    return value;
  }
  throw new AppError(`Invalid ${field} timestamp received from API`, {
    code: 'VALIDATION_ERROR',
    context: { field },
  });
}

function parseEnum<T extends string>(
  value: unknown,
  guard: (candidate: string) => candidate is T,
  field: string,
): T {
  if (typeof value === 'string' && guard(value)) {
    return value;
  }
  throw new AppError(`Invalid ${field} received from API`, {
    code: 'VALIDATION_ERROR',
    context: { field },
  });
}

function parseCurrency(value: unknown): CurrencyCode {
  if (typeof value === 'string' && isSupportedCurrency(value)) {
    return value;
  }
  throw new AppError('Unsupported currency code received from API', {
    code: 'VALIDATION_ERROR',
    context: { field: 'currency' },
  });
}

function parseSafeMinorUnit(value: unknown, field: string, min: number): number {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= min) {
    return value === 0 ? 0 : value;
  }
  throw new AppError(`Invalid ${field} received from API`, {
    code: 'VALIDATION_ERROR',
    context: { field },
  });
}

export const walletAdapter: DtoMapper<
  WalletDto,
  Wallet,
  CreateWalletInput,
  CreateWalletDto,
  UpdateWalletInput,
  UpdateWalletDto
> = {
  fromDto(dto) {
    const currency = parseCurrency(dto.currency);
    const availableBalance = createMoney(
      parseSafeMinorUnit(dto.available_balance_minor, 'available_balance_minor', 0),
      currency,
    );
    const reservedBalance = createMoney(
      parseSafeMinorUnit(dto.reserved_balance_minor, 'reserved_balance_minor', 0),
      currency,
    );
    const dailyLimit = createMoney(
      parseSafeMinorUnit(dto.daily_limit_minor, 'daily_limit_minor', 1),
      currency,
    );

    try {
      getWalletTotalBalance({ availableBalance, reservedBalance });
    } catch {
      throw new AppError('Wallet total balance exceeds safe integer range', {
        code: 'VALIDATION_ERROR',
        context: { field: 'available_balance_minor' },
      });
    }

    return {
      id: parseRequiredString(dto.id, 'id'),
      walletCode: parseRequiredString(dto.wallet_code, 'wallet_code'),
      label: parseRequiredString(dto.label, 'label'),
      ownerId: parseRequiredString(dto.owner_id, 'owner_id'),
      ownerName: parseRequiredString(dto.owner_name, 'owner_name'),
      accountType: parseEnum(dto.account_type, isWalletAccountType, 'account_type'),
      availableBalance,
      reservedBalance,
      dailyLimit,
      status: parseEnum(dto.status, isWalletStatus, 'status'),
      createdAt: parseIsoTimestamp(dto.created_at, 'created_at'),
      updatedAt: parseIsoTimestamp(dto.updated_at, 'updated_at'),
    };
  },

  toCreateDto(input) {
    return {
      label: input.label,
      owner_id: input.ownerId,
      owner_name: input.ownerName,
      account_type: input.accountType,
      currency: input.dailyLimit.currency,
      daily_limit_minor: input.dailyLimit.amountMinor,
    };
  },

  toUpdateDto(input) {
    const dto: { -readonly [K in keyof UpdateWalletDto]: UpdateWalletDto[K] } = {};
    if (input.label !== undefined) dto.label = input.label;
    if (input.ownerName !== undefined) dto.owner_name = input.ownerName;
    if (input.accountType !== undefined) dto.account_type = input.accountType;
    if (input.dailyLimit !== undefined) {
      dto.daily_limit_minor = input.dailyLimit.amountMinor;
    }
    return dto;
  },
};

export function toWalletListQuery(
  params: TableQueryParams<WalletFilterCriteria, WalletSortField>,
): WalletListQuery {
  // URL values are user-editable; drop anything outside the allowed domain sets.
  const { status, accountType, currency } = params.filters;
  const validSort = params.sort && isWalletSortField(params.sort.field) ? params.sort : null;
  return {
    page: params.page,
    size: params.size,
    sort: formatSortParam(validSort),
    search: params.search.trim() || undefined,
    status: isWalletStatus(status) ? status : undefined,
    accountType: isWalletAccountType(accountType) ? accountType : undefined,
    currency: isSupportedCurrency(currency) ? currency : undefined,
  };
}

export function toWalletExportQuery(
  params: TableQueryParams<WalletFilterCriteria, WalletSortField>,
): WalletExportQuery {
  const { page: _page, size: _size, ...exportQuery } = toWalletListQuery(params);
  return exportQuery;
}
