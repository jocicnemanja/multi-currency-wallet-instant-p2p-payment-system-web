import { setupWorker } from 'msw/browser';
import { transactionHandlers } from '../features/transactions/mocks/transaction.handlers';

export const worker = setupWorker(...transactionHandlers);
