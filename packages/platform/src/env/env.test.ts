import { describe, expect, it } from 'vitest';
import { parseAppEnv } from './env';

describe('parseAppEnv', () => {
  it('applies safe defaults when optional environment variables are omitted', () => {
    expect(parseAppEnv({})).toEqual({
      apiBaseUrl: '/api',
      enableMocks: true,
      defaultLocale: 'en-US',
      defaultTimeZone: 'UTC',
    });
  });

  it('parses explicit production settings and disables mocks when VITE_ENABLE_MOCKS=false', () => {
    expect(
      parseAppEnv({
        VITE_API_BASE_URL: 'https://api.wallet.example.com',
        VITE_ENABLE_MOCKS: 'false',
        VITE_DEFAULT_LOCALE: 'de-DE',
        VITE_DEFAULT_TIMEZONE: 'Europe/Berlin',
      }),
    ).toEqual({
      apiBaseUrl: 'https://api.wallet.example.com',
      enableMocks: false,
      defaultLocale: 'de-DE',
      defaultTimeZone: 'Europe/Berlin',
    });
  });
});
