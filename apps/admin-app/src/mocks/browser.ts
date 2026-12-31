import { setupWorker } from 'msw/browser';
import { transactionHandlers } from '../features/transactions/testing/transaction-handlers';
import { walletHandlers } from '../features/wallets/testing/wallet-handlers';

export const worker = setupWorker(...transactionHandlers, ...walletHandlers);
