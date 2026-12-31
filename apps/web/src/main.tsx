import '@repo/ui/styles/fonts.css';
import '@repo/ui/styles/tokens.css';
import '@repo/ui/styles/reset.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app';
import { parseEnv } from './config/env';
import { AppProviders } from './providers/app-providers';

async function bootstrap(): Promise<void> {
  const env = parseEnv(import.meta.env);

  const shouldStartMocks =
    (import.meta.env.DEV && env.enableMocks) ||
    import.meta.env.VITE_ENABLE_MOCKS === 'true';

  if (shouldStartMocks) {
    const { worker } = await import('./mocks/browser');
    await worker.start({ onUnhandledRequest: 'bypass' });
  }

  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error('Root element #root was not found.');
  }

  createRoot(rootElement).render(
    <StrictMode>
      <AppProviders env={env}>
        <App />
      </AppProviders>
    </StrictMode>,
  );
}

void bootstrap();
