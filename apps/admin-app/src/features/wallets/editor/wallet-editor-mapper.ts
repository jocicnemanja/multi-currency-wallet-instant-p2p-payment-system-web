import { SUPPORTED_CURRENCIES, formatMinorToMajorString, parseMajorToMinor } from '@repo/money';
import { AppError } from '@repo/platform';
import type { FieldErrorMap } from '@repo/sdk';
import type { SelectOption } from '@repo/ui';
import {
  WALLET_ACCOUNT_TYPES,
  type CreateWalletInput,
  type UpdateWalletInput,
  type Wallet,
} from '../model/wallet';
import { getWalletAccountTypeLabel } from '../model/wallet-display';
import type { WalletEditorValues } from './wallet-editor-schema';

export type WalletEditorOptions = Readonly<
  Record<'accountType' | 'currency', readonly SelectOption[]>
>;

function toOptions<T extends string>(
  values: readonly T[],
  getLabel: (value: T) => string,
): readonly SelectOption[] {
  return values.map((value) => ({ value, label: getLabel(value) }));
}

export const WALLET_EDITOR_OPTIONS: WalletEditorOptions = {
  accountType: toOptions(WALLET_ACCOUNT_TYPES, getWalletAccountTypeLabel),
  currency: toOptions(SUPPORTED_CURRENCIES, (value) => value),
};

export function createEmptyWalletEditorValues(): WalletEditorValues {
  return {
    label: '',
    ownerId: '',
    ownerName: '',
    accountType: 'CUSTOMER',
    currency: 'USD',
    dailyLimit: '',
  };
}

export const walletEditorMapper = {
  toFormValues(wallet: Wallet): WalletEditorValues {
    return {
      label: wallet.label,
      ownerId: wallet.ownerId,
      ownerName: wallet.ownerName,
      accountType: wallet.accountType,
      currency: wallet.dailyLimit.currency,
      dailyLimit: formatMinorToMajorString(wallet.dailyLimit),
    };
  },

  toCreateInput(values: WalletEditorValues): CreateWalletInput {
    return {
      label: values.label.trim(),
      ownerId: values.ownerId.trim(),
      ownerName: values.ownerName.trim(),
      accountType: values.accountType,
      dailyLimit: parseMajorToMinor(values.dailyLimit, values.currency),
    };
  },

  /** Updates mutable metadata and daily limit only; currency and ownerId are immutable. */
  toUpdateInput(values: WalletEditorValues, original: Wallet): UpdateWalletInput {
    const lockedCurrency = original.dailyLimit.currency;
    if (values.currency !== lockedCurrency) {
      throw new AppError('Wallet currency cannot be changed after creation', {
        code: 'VALIDATION_ERROR',
        context: { field: 'currency' },
      });
    }
    return {
      label: values.label.trim(),
      ownerName: values.ownerName.trim(),
      accountType: values.accountType,
      dailyLimit: parseMajorToMinor(values.dailyLimit, lockedCurrency),
    };
  },
};

const FORM_FIELD_BY_WIRE_FIELD: Readonly<Record<string, keyof WalletEditorValues>> = {
  label: 'label',
  owner_id: 'ownerId',
  owner_name: 'ownerName',
  account_type: 'accountType',
  currency: 'currency',
  daily_limit_minor: 'dailyLimit',
};

export interface WalletEditorFieldError {
  readonly field: keyof WalletEditorValues;
  readonly message: string;
}

export function toWalletEditorFieldErrors(fieldErrors: FieldErrorMap): WalletEditorFieldError[] {
  return Object.entries(fieldErrors).flatMap(([wireField, messages]) => {
    const field = FORM_FIELD_BY_WIRE_FIELD[wireField];
    const message = messages[0];
    return field && message ? [{ field, message }] : [];
  });
}
