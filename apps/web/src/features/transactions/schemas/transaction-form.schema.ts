import { z } from 'zod';
import type { CurrencyCode } from '@repo/types';
import { CURRENCY_EXPONENTS, toMinor } from '@repo/utils';
import { TRANSACTION_CATEGORIES, TRANSACTION_DIRECTIONS } from '../types/transaction.types';

const CURRENCY_VALUES = Object.keys(CURRENCY_EXPONENTS) as [CurrencyCode, ...CurrencyCode[]];

export const transactionFormSchema = z
  .object({
    description: z.string().trim().min(2, 'Description must be at least 2 characters').max(120),
    counterpartyName: z.string().trim().max(120),
    amount: z
      .string()
      .trim()
      .regex(/^\d+(?:\.\d{1,3})?$/, 'Enter a valid positive amount'),
    currency: z.enum(CURRENCY_VALUES),
    direction: z.enum(TRANSACTION_DIRECTIONS),
    category: z.enum(TRANSACTION_CATEGORIES),
    occurredAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date is required'),
  })
  .superRefine((values, ctx) => {
    try {
      if (toMinor(values.amount, values.currency) <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['amount'],
          message: 'Amount must be greater than zero',
        });
      }
    } catch (error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['amount'],
        message: error instanceof Error ? error.message : 'Invalid amount for currency',
      });
    }
  });

export type TransactionFormValues = z.infer<typeof transactionFormSchema>;
