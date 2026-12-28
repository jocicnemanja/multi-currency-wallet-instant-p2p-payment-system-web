import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ALLOWED_LOG_FIELDS,
  REDACTED_VALUE,
  createConsoleLogger,
  type LogEntry,
} from './logger';

describe('allowlist-redacting logger (PII & card data safety)', () => {
  it('redacts PAN, CVV, CPF, tokens, passwords, emails, and query strings from payment & signup logs', () => {
    const captured: LogEntry[] = [];
    const logger = createConsoleLogger('debug', {
      // Even if a caller mistakenly adds sensitive fields to allowedFields, forbidden keys stay blocked.
      allowedFields: [...DEFAULT_ALLOWED_LOG_FIELDS, 'pan', 'cvv', 'password', 'token'],
      sink: (entry) => captured.push(entry),
    });

    const samplePan = '4532015112830366';
    const sampleCvv = '734';
    const sampleCpf = '123.456.789-09';
    const sampleToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyLTEyMyJ9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    const samplePassword = 'SuperSecretPassword!99';
    const sampleEmail = 'alice.customer@example.com';

    logger.info('Submitting payment request', {
      method: 'POST',
      path: `https://api.wallet.example.com/v1/transactions?cpf=${sampleCpf}&email=${sampleEmail}`,
      requestId: 'req-9911',
      idempotencyKey: 'idem-4422',
      currency: 'USD',
      pan: samplePan,
      cvv: sampleCvv,
      cpf: sampleCpf,
      token: sampleToken,
      authorization: `Bearer ${sampleToken}`,
      counterpartyName: 'Alice Customer',
      email: sampleEmail,
    });

    logger.error(
      `Signup failed for ${sampleEmail} with card ${samplePan}`,
      new Error(`Auth header Bearer ${sampleToken} rejected for CPF ${sampleCpf}`),
      {
        operation: 'customer.signup',
        status: 422,
        password: samplePassword,
        payload: { pan: samplePan, cvv: sampleCvv, password: samplePassword },
      },
    );

    const serialized = JSON.stringify(captured);

    expect(serialized).not.toContain(samplePan);
    expect(serialized).not.toContain(sampleCvv);
    expect(serialized).not.toContain(sampleCpf);
    expect(serialized).not.toContain(sampleToken);
    expect(serialized).not.toContain(samplePassword);
    expect(serialized).not.toContain(sampleEmail);

    expect(captured[0]?.context).toMatchObject({
      method: 'POST',
      path: 'https://api.wallet.example.com/v1/transactions',
      requestId: 'req-9911',
      idempotencyKey: 'idem-4422',
      currency: 'USD',
      pan: REDACTED_VALUE,
      cvv: REDACTED_VALUE,
      cpf: REDACTED_VALUE,
      token: REDACTED_VALUE,
      counterpartyName: REDACTED_VALUE,
    });
  });
});
