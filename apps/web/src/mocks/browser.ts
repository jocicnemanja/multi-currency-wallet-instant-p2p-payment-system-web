import { setupWorker } from 'msw/browser';
import { financeMswHandlers } from '@repo/feature-finance';

export const worker = setupWorker(...financeMswHandlers);
