import { setupWorker } from 'msw/browser';
import { transactionHandlers } from '../features/transactions/testing/transaction-handlers';

export const worker = setupWorker(...transactionHandlers);
