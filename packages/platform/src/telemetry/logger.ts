export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  readonly level: LogLevel;
  readonly message: string;
  readonly context?: Readonly<Record<string, unknown>>;
  readonly error?: Readonly<Record<string, unknown>>;
}

export type LogSink = (entry: LogEntry) => void;

export interface Logger {
  debug(message: string, context?: Readonly<Record<string, unknown>>): void;
  info(message: string, context?: Readonly<Record<string, unknown>>): void;
  warn(message: string, context?: Readonly<Record<string, unknown>>): void;
  error(message: string, error?: unknown, context?: Readonly<Record<string, unknown>>): void;
}

export interface LoggerOptions {
  readonly allowedFields?: readonly string[];
  readonly sink?: LogSink;
}

export const REDACTED_VALUE = '[REDACTED]';

export const DEFAULT_ALLOWED_LOG_FIELDS = [
  'method',
  'path',
  'status',
  'attempt',
  'maxRetries',
  'requestId',
  'correlationId',
  'idempotencyKey',
  'errorCode',
  'durationMs',
  'operation',
  'currency',
  'resource',
  'reason',
] as const;

const FORBIDDEN_FIELD_NAMES: ReadonlySet<string> = new Set([
  'pan',
  'card_number',
  'cardnumber',
  'cvv',
  'cvc',
  'security_code',
  'securitycode',
  'password',
  'passwd',
  'secret',
  'token',
  'accesstoken',
  'access_token',
  'refreshtoken',
  'refresh_token',
  'authorization',
  'cpf',
  'cnpj',
  'ssn',
  'iban',
  'account_number',
  'accountnumber',
  'email',
  'phone',
  'body',
  'payload',
]);

const LOG_LEVEL_PRIORITY: Readonly<Record<LogLevel, number>> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const BEARER_PATTERN = /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
const JWT_PATTERN = /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g;
const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const CPF_PATTERN = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const PAN_CANDIDATE_PATTERN = /\b(?:\d[ -]*?){13,19}\b/g;

export function sanitizeLogUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    const queryIndex = trimmed.search(/[?#]/);
    return queryIndex === -1 ? trimmed : trimmed.slice(0, queryIndex);
  }
}

export function scrubSensitiveText(input: string): string {
  return input
    .replace(BEARER_PATTERN, `Bearer ${REDACTED_VALUE}`)
    .replace(JWT_PATTERN, REDACTED_VALUE)
    .replace(EMAIL_PATTERN, REDACTED_VALUE)
    .replace(PAN_CANDIDATE_PATTERN, REDACTED_VALUE)
    .replace(CPF_PATTERN, REDACTED_VALUE);
}

function isForbiddenKey(key: string): boolean {
  const normalized = key.trim().toLowerCase().replace(/[-_]/g, '');
  return FORBIDDEN_FIELD_NAMES.has(key.trim().toLowerCase()) || FORBIDDEN_FIELD_NAMES.has(normalized);
}

function sanitizeAllowedValue(key: string, value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    const urlCleaned =
      key === 'path' || key === 'url' ? sanitizeLogUrl(value) : value;
    return scrubSensitiveText(urlCleaned);
  }
  return REDACTED_VALUE;
}

/**
 * Redacts log context by explicit allowlist. Any key outside `allowedFields` or matching
 * forbidden PII/PCI/credential identifiers is replaced with `[REDACTED]`.
 */
export function redactLogContext(
  context: Readonly<Record<string, unknown>> | undefined,
  allowedFields: readonly string[] = DEFAULT_ALLOWED_LOG_FIELDS,
): Readonly<Record<string, unknown>> | undefined {
  if (!context) {
    return undefined;
  }
  const allowSet = new Set(allowedFields);
  const redacted: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(context)) {
    if (!allowSet.has(key) || isForbiddenKey(key)) {
      redacted[key] = REDACTED_VALUE;
    } else {
      redacted[key] = sanitizeAllowedValue(key, value);
    }
  }

  return redacted;
}

function serializeError(
  error: unknown,
  allowedFields: readonly string[],
): Readonly<Record<string, unknown>> | undefined {
  if (error === undefined || error === null) {
    return undefined;
  }
  if (error instanceof Error) {
    const maybeCode = (error as { readonly code?: unknown }).code;
    const maybeContext = (error as { readonly context?: unknown }).context;
    return {
      name: error.name,
      message: scrubSensitiveText(error.message),
      ...(typeof maybeCode === 'string' ? { code: maybeCode } : {}),
      ...(maybeContext && typeof maybeContext === 'object'
        ? {
            context: redactLogContext(
              maybeContext as Readonly<Record<string, unknown>>,
              allowedFields,
            ),
          }
        : {}),
    };
  }
  if (typeof error === 'string') {
    return { message: scrubSensitiveText(error) };
  }
  return { message: REDACTED_VALUE };
}

function defaultConsoleSink(entry: LogEntry): void {
  const prefix = `[${entry.level}] ${entry.message}`;
  switch (entry.level) {
    case 'debug':
      console.debug(prefix, entry.context ?? '');
      break;
    case 'info':
      console.info(prefix, entry.context ?? '');
      break;
    case 'warn':
      console.warn(prefix, entry.context ?? '');
      break;
    case 'error':
      console.error(prefix, entry.error ?? '', entry.context ?? '');
      break;
  }
}

export function createConsoleLogger(
  minLevel: LogLevel = 'info',
  options?: LoggerOptions,
): Logger {
  const threshold = LOG_LEVEL_PRIORITY[minLevel];
  const allowedFields = options?.allowedFields ?? DEFAULT_ALLOWED_LOG_FIELDS;
  const sink = options?.sink ?? defaultConsoleSink;

  const emit = (
    level: LogLevel,
    message: string,
    context?: Readonly<Record<string, unknown>>,
    error?: unknown,
  ) => {
    if (LOG_LEVEL_PRIORITY[level] < threshold) {
      return;
    }
    sink({
      level,
      message: scrubSensitiveText(message),
      context: redactLogContext(context, allowedFields),
      error: serializeError(error, allowedFields),
    });
  };

  return {
    debug(message, context) {
      emit('debug', message, context);
    },
    info(message, context) {
      emit('info', message, context);
    },
    warn(message, context) {
      emit('warn', message, context);
    },
    error(message, error, context) {
      emit('error', message, context, error);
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
