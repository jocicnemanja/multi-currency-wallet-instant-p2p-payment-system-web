import { z } from 'zod';
import { TRANSACTION_DIRECTIONS } from '@repo/models';
import { CURRENCY_EXPONENTS, parseMajorToMinor, type CurrencyCode } from '@repo/utils';

const CURRENCY_VALUES = Object.keys(CURRENCY_EXPONENTS) as [CurrencyCode, ...CurrencyCode[]];

export const TRANSACTION_FORM_SCHEMA = z
  .object({
    description: z.string().trim().min(2, 'Description must be at least 2 characters').max(120),
    counterpartyName: z.string().trim().max(120).optional(),
    amount: z
      .string()
      .trim()
      .regex(/^\d+(?:\.\d{1,3})?$/, 'Enter a valid positive amount'),
    currency: z.enum(CURRENCY_VALUES),
    direction: z.enum(TRANSACTION_DIRECTIONS),
    category: z.string().trim().min(2, 'Category is required').max(60),
    occurredAt: z.string().trim().min(1, 'Date is required'),
  })
  .superRefine((values, ctx) => {
    try {
      const money = parseMajorToMinor(values.amount, values.currency);
      if (money.amountMinor <= 0) {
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

export type TransactionFormValues = z.infer<typeof TRANSACTION_FORM_SCHEMA>;
