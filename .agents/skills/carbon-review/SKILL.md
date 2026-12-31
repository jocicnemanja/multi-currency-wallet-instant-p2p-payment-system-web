---
name: carbon-review
description: >-
  Run a focused, read-only code review using Gemini Carbon on staged or branch
  changes before opening a PR—especially for critical paths (packages/money,
  packages/sdk, transactions, payments, auth, and shared state/providers).
  Use when the user asks for a "carbon review", "pre-PR review", or critical
  code review.
---

# Carbon Review (Local Pre-PR Review)

Perform a high-signal, read-only code review using **Gemini Carbon** before
opening a PR on critical areas of this monorepo.

## Critical Paths in This Repository

- `packages/money/**` — monetary arithmetic, rounding, Dinero.js usage, currency formatting
- `packages/sdk/**` — HTTP client, idempotency keys, retry policy, error mapping, pagination
- `apps/**/transactions/**` — transaction list, detail, editor, filters, API hooks
- `apps/**/payments/**` — payment/transfer flows and validation
- `apps/**/auth/**` — authentication, session handling, route guards
- `apps/**/providers/**` — global app state, query clients, API client providers
- `packages/platform/src/env/**` and `packages/platform/src/telemetry/**` — env validation, logging, telemetry

## Procedure

1. **Collect the change set**:
   - Check `git status --short` and `git diff --staged --stat`.
   - If staged changes exist, review `git diff --staged`.
   - Otherwise, if there are unstaged changes, review `git diff`; if the working tree is clean on a feature branch, review `git diff main...HEAD`.
   - Note which critical paths (if any) are touched.

2. **Delegate the review to Gemini Carbon**:
   - Invoke the `research` subagent with `Model: "Gemini Carbon (High)"` (or `"Gemini Carbon (Medium)"` if the user explicitly asks for a faster pass) and `Role: "Carbon Code Reviewer"`.
   - Pass the exact list of changed files, the diff (or instruct it to inspect the modified files), and the checklist below.
   - Keep the review strictly **read-only** — do not edit files unless the user explicitly asks to apply fixes afterward.

3. **Review Checklist**:
   - **Money & Precision**: No floating-point arithmetic on amounts; explicit minor units and ISO 4217 exponents; single rounding policy; safe currency mismatch checks; Dinero.js best practices.
   - **Idempotency & Retries**: Mutating payment/transfer requests carry idempotency keys; retries are bounded and restricted to retryable errors; timeout / unknown-outcome states are handled safely.
   - **Transactions, Payments & State**: Double-submit protection, race conditions, stale closures, query cache invalidation, URL/table param synchronization, error boundary handling.
   - **Security & PII**: No sensitive customer/payment data, tokens, or secrets leaked into logs, telemetry, URLs, or error messages.
   - **Tests**: Missing unit/integration coverage for edge cases (zero/negative amounts, currency boundaries, retry/error paths).

4. **Output Format**:
   Present a concise summary with:
   - **Scope**: Branch/diff reviewed and critical areas matched.
   - **Verdict**: `Ready for PR` | `Review comments to address` | `Blocker found`.
   - **Findings** grouped by severity (`Blocker`, `High`, `Medium`, `Low`), each with:
     - `file:line`
     - Problem & impact
     - Concrete fix + recommended test
   - If no issues are found, state that explicitly and note any untested assumptions.
