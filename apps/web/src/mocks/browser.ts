import { setupWorker } from 'msw/browser';
import { financeMswHandlers } from '../features/finance';

export const worker = setupWorker(...financeMswHandlers);
