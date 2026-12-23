export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface Logger {
  debug(message: string, context?: Readonly<Record<string, unknown>>): void;
  info(message: string, context?: Readonly<Record<string, unknown>>): void;
  warn(message: string, context?: Readonly<Record<string, unknown>>): void;
  error(message: string, error?: unknown, context?: Readonly<Record<string, unknown>>): void;
}

const LOG_LEVEL_PRIORITY: Readonly<Record<LogLevel, number>> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

export function createConsoleLogger(minLevel: LogLevel = 'info'): Logger {
  const threshold = LOG_LEVEL_PRIORITY[minLevel];

  return {
    debug(message, context) {
      if (LOG_LEVEL_PRIORITY.debug >= threshold) {
        console.debug(`[debug] ${message}`, context ?? '');
      }
    },
    info(message, context) {
      if (LOG_LEVEL_PRIORITY.info >= threshold) {
        console.info(`[info] ${message}`, context ?? '');
      }
    },
    warn(message, context) {
      if (LOG_LEVEL_PRIORITY.warn >= threshold) {
        console.warn(`[warn] ${message}`, context ?? '');
      }
    },
    error(message, error, context) {
      if (LOG_LEVEL_PRIORITY.error >= threshold) {
        console.error(`[error] ${message}`, error ?? '', context ?? '');
      }
    },
  };
}

export function createNoopLogger(): Logger {
  return {
    debug() {},
    info() {},
    warn() {},
    error() {},
  };
}
