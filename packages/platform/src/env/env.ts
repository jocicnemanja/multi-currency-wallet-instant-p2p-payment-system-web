import { z } from 'zod';

const APP_ENV_SCHEMA = z.object({
  VITE_API_BASE_URL: z.string().min(1).default('/api'),
  VITE_ENABLE_MOCKS: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value !== 'false'),
  VITE_DEFAULT_LOCALE: z.string().min(2).default('en-US'),
  VITE_DEFAULT_TIMEZONE: z.string().min(2).default('UTC'),
});

export interface AppEnv {
  readonly apiBaseUrl: string;
  readonly enableMocks: boolean;
  readonly defaultLocale: string;
  readonly defaultTimeZone: string;
}

export function parseAppEnv(rawEnv: Readonly<Record<string, unknown>>): AppEnv {
  const parsed = APP_ENV_SCHEMA.parse(rawEnv);
  return {
    apiBaseUrl: parsed.VITE_API_BASE_URL,
    enableMocks: parsed.VITE_ENABLE_MOCKS,
    defaultLocale: parsed.VITE_DEFAULT_LOCALE,
    defaultTimeZone: parsed.VITE_DEFAULT_TIMEZONE,
  };
}
