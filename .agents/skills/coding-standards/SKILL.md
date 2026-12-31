---
name: coding-standards
description: >-
  Repository-specific TypeScript, ESLint, Prettier, naming, dependency-boundary,
  fintech safety, and Vitest testing standards for this monorepo. Use when
  writing, planning, refactoring, or reviewing any code in apps/* or packages/*.
---

# Coding Standards

Enforceable standards for `multi-currency-wallet-instant-p2p-payment-system-web`,
grounded in `@repo/config`, ADRs 0001–0003, and the root toolchain.

## 1. TypeScript & Formatting

- **Strict compiler settings** (`packages/config/tsconfig/base.json`):
  - `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`,
    `noFallthroughCasesInSwitch: true`, `verbatimModuleSyntax: true`,
    `noUnusedLocals: true`, `noUnusedParameters: true`.
- **ESLint rules** (`packages/config/eslint/base.mjs`, `react.mjs`):
  - `@typescript-eslint/no-explicit-any`: `error` — never use `any`.
  - `@typescript-eslint/consistent-type-imports`: `error` with inline style
    (`import { addMoney, type Money } from '@repo/money';` or `import type { ... }`).
  - `@typescript-eslint/no-unused-vars`: `error` (prefix intentionally unused
    parameters/variables with `_`).
  - `react-hooks` and `jsx-a11y` recommended rules apply to `**/*.{tsx,jsx}` and
    `**/use-*.ts`.
- **Prettier** (`packages/config/prettier/index.cjs`):
  - `semi: true`, `singleQuote: true`, `trailingComma: 'all'`, `printWidth: 100`,
    `tabWidth: 2`.
- **Explicit return types**: Annotate exported functions, React components
  (`: ReactElement`), and domain helpers clearly; prefer `readonly` arrays and
  `readonly` properties on domain models and discriminated unions.

## 2. Monorepo & Dependency Boundaries

Enforced automatically by `eslint-plugin-boundaries` and `no-restricted-imports`:

- **Strict one-way DAG**:
  - Leaf packages (`@repo/money`, `@repo/platform`, `@repo/ui`) have **zero**
    internal `@repo/*` dependencies.
  - `@repo/sdk` depends **only** on `@repo/platform`.
  - Apps (`apps/web`, `apps/admin-app`) may import `@repo/*` packages and their
    own `features/*`, never each other.
- **No deep package imports**: Never import `@repo/*/src/**` or
  `packages/*/src/**`; always import from declared package exports.
- **Entity-agnostic packages**: Never put business entities (`transactions`,
  `wallets`, `payouts`, etc.) inside `packages/*`.
- **Feature isolation**: A feature imports only its own files and `@repo/*`
  packages—never another feature and never surrounding app code (`providers/`,
  `routes/`, `config/`).
- **Feature entry point**: App code imports a feature **only** through
  `features/<features>/index.ts` (with `testing/*.ts` allowed solely for MSW
  setup and route tests).
- **UI primitive encapsulation**: Only `packages/ui` may import
  `react-aria-components`. All apps and features consume `@repo/ui`.
- **Dependency versions**: Shared third-party packages are pinned once in
  `pnpm-workspace.yaml` under `catalog:` and referenced via `"catalog:"`.

## 3. Naming Conventions

| Artifact | Convention | Example |
| :--- | :--- | :--- |
| Feature folder | Plural kebab-case | `features/transactions/` |
| Feature root view | Plural `<features>-view.tsx` | `transactions-view.tsx` |
| Route module | `<feature>-route.tsx` exporting named `Component` | `transactions-route.tsx` |
| Slice files | Singular `<entity>-<role>.ts(x)` | `transaction-policy.ts` |
| Hooks | `use-<entity>-<capability>.ts` | `use-transaction-editor.ts` |
| Dot suffixes | Reserved strictly for `.test.ts(x)` and `.module.css` | `transaction-adapter.test.ts` |
| Role vocabulary | `contracts`, `adapter`, `client`, `keys`, `queries`, `mutations`, `policy`, `display`, `presenter`, `schema`, `mapper` | `transaction-list-presenter.ts` |
| Component vs. Type | Concrete widget suffix vs. `-Criteria` / `-Query` / `-Input` | `TransactionFilterBar` vs. `TransactionFilterCriteria` |

## 4. Fintech & Safety Standards

- **Money (`@repo/money`)**:
  - Represent amounts as integer minor units paired with an ISO 4217
    `CurrencyCode` (`createMoney`, `fromMinor`, `parseMajorToMinor`).
  - Never use floating-point arithmetic on money; never sum, compare, or average
    mixed currencies (aggregate strictly per currency); split amounts with
    `allocateMoney` (largest-remainder).
- **HTTP, Retries & Idempotency (`@repo/sdk`)**:
  - `HttpClient` owns transient retries; TanStack Query sets `retry: false` for
    both queries and mutations.
  - Safe `GET` requests retry automatically; mutating calls (`POST`/`PATCH`)
    auto-retry **only** with a deterministic `Idempotency-Key`.
  - Generate `idempotencyKey` (`crypto.randomUUID()`) once when initiating a
    create intent (e.g., opening a create modal), and reuse it across retries of
    the same submission.
  - Translate server validation errors with `isApiError(error)` into form field
    errors or `root.serverError`.
- **Logging & PII (`@repo/platform`)**:
  - Use `@repo/platform`'s allowlist-redacting `Logger`; never log raw PANs,
    CVVs, CPFs, tokens, emails, full URLs with query strings, or untrusted error
    payloads.
- **No native browser dialogs**: Never call `window.confirm` or bare `confirm`
  (blocked by ESLint); use `@repo/ui`'s `ConfirmDialog`.
- **Dev-only instrumentation**: Gate MSW mocks (`./mocks/browser`) and TanStack
  Query Devtools behind `import.meta.env.DEV` dynamic imports so production
  bundles tree-shake them out completely.

## 5. Testing Standards

Configured in `vitest.workspace.ts`:

- **`unit-node` (`*.test.ts`, Node env)**: Pure domain policies, money math,
  wire adapters, SDK clients, presenters, Zod schemas, form mappers, CSV
  serializers.
- **`ui-jsdom` (`*.test.tsx`, JSDOM env)**: UI primitives, route integration
  tests, and accessibility checks (`vitest-axe`).
- **MSW integration**: Feature tests import fixtures/handlers from
  `features/<features>/testing/`, run `setupServer(...handlers)` with
  `onUnhandledRequest: 'error'`, and reset both handlers and in-memory stores in
  `afterEach`.
- **User-centric queries**: Use `@testing-library/react` accessible role/label
  queries (`getByRole`, `findByRole`) and `@testing-library/user-event`
  (`userEvent.setup({ delay: null })`).

## 6. Verification Gate

Before considering any change complete, run from the repository root:

```bash
pnpm typecheck
pnpm lint
pnpm test
```

Run `pnpm build` additionally whenever changing routes, Vite config, package
exports, or bundle-splitting boundaries.
