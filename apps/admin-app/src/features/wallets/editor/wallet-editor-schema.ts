import { z } from 'zod';
import { CURRENCY_EXPONENTS, toMinor, type CurrencyCode } from '@repo/money';
import { WALLET_ACCOUNT_TYPES } from '../model/wallet';

const CURRENCY_VALUES = Object.keys(CURRENCY_EXPONENTS) as [CurrencyCode, ...CurrencyCode[]];

export const walletEditorSchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(2, 'Label must be at least 2 characters')
      .max(80, 'Label must be at most 80 characters'),
    ownerId: z
      .string()
      .trim()
      .regex(
        /^[A-Za-z0-9_-]{2,64}$/,
        'Owner ID must be 2–64 letters, numbers, hyphens, or underscores',
      ),
    ownerName: z
      .string()
      .trim()
      .min(2, 'Owner name must be at least 2 characters')
      .max(120, 'Owner name must be at most 120 characters'),
    accountType: z.enum(WALLET_ACCOUNT_TYPES),
    currency: z.enum(CURRENCY_VALUES),
    dailyLimit: z
      .string()
      .trim()
      .regex(/^\d+(?:\.\d+)?$/, 'Enter a valid positive daily limit'),
  })
  .superRefine((values, ctx) => {
    if (!/^\d+(?:\.\d+)?$/.test(values.dailyLimit)) {
      return;
    }
    try {
      if (toMinor(values.dailyLimit, values.currency) <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['dailyLimit'],
          message: 'Daily limit must be greater than zero',
        });
      }
    } catch (error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dailyLimit'],
        message: error instanceof Error ? error.message : 'Invalid daily limit for currency',
      });
    }
  });

export type WalletEditorValues = z.infer<typeof walletEditorSchema>;
