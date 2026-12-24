import { setupWorker } from 'msw/browser';
import { financeMswHandlers } from '../features/finance/mocks';

export const worker = setupWorker(...financeMswHandlers);
