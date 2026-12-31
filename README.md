# multi-currency-wallet-instant-p2p-payment-system-web

A React 19 + TypeScript enterprise fintech monorepo with a customer wallet app, a back-office admin app, and cohesive entity-agnostic capability packages.

## Why This Monorepo Architecture?

Customer wallets (`@repo/web`) and back-office operations (`@repo/admin-app`) require **separate builds, privilege boundaries, and deployments**, yet must never drift on **financial arithmetic, idempotent HTTP transport, PII-safe logging, or accessible UI primitives**:

- **Independent security & deployment surfaces:** Customer and admin apps ship as isolated Vite bundles so privileged back-office routes and operational controls never leak into public client assets.
- **Cohesive entity-agnostic packages:** Instead of generic `types/` and `utils/` buckets, types live alongside their runtime invariants and tests (`@repo/money`, `@repo/platform`, `@repo/sdk`, `@repo/ui`).
- **Isolated business features:** Shared packages stay 100% entity-agnostic. Every business domain (`transactions`, future `payouts`, `wallets`, `settlements`) lives inside `apps/*/src/features/<features>/` so customer UX and back-office workflows evolve independently.
- **Atomic verification & enforced boundaries:** A single `pnpm` `catalog:`, Turborepo task pipeline, and `@repo/config` ESLint boundary graph typecheck, lint, and test cross-package changes across all apps and packages in one pass.

See [ADR 0001: Monorepo Architecture](./docs/adr/0001-monorepo-architecture.md), [ADR 0002: Vertical Capability-Slice Feature Structure](./docs/adr/0002-vertical-capability-slice-feature-structure.md), [ADR 0003: Route-Level Lazy Loading & Bundle Splitting](./docs/adr/0003-route-level-lazy-loading-and-code-splitting.md), [ADR 0004: Multi-Model AI Feature Development Workflow](./docs/adr/0004-multi-model-ai-feature-development-workflow.md), and [ADR 0005: CI/CD Pipeline, Two-Environment Topology & Railway Static SPA Deployment](./docs/adr/0005-ci-cd-railway-environments-and-spa-deployment.md) for full architectural decisions.

## Packages & Apps

| Package           | Path                | Responsibility                                                                                                                           |
| ----------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `@repo/web`       | `apps/web`          | Customer wallet SPA                                                                                                                      |
| `@repo/admin-app` | `apps/admin-app`    | Back-office admin SPA: transaction CRUD, guarded status transitions, bulk CSV export                                                     |
| `@repo/money`     | `packages/money`    | Zero-dependency financial kernel: integer minor-unit `Money`, ISO 4217 exponents (`0`, `2`, `3`), allocation, rate math, FX conversion   |
| `@repo/platform`  | `packages/platform` | Runtime infrastructure: `AppError`, allowlist-redacting `Logger` (PII/PCI safe), dates, typed `parseAppEnv`, URL params, file downloads  |
| `@repo/sdk`       | `packages/sdk`      | Entity-agnostic fintech transport SDK: idempotency-safe `HttpClient`, `ApiError`, `RetryPolicy`, `PageResponse<T>`, `ApiClientProvider`  |
| `@repo/ui`        | `packages/ui`       | Zero-internal-dep design system: tokens, accessible React Aria primitives (`DataGrid`, `Dialog`, `Drawer`), `Tone`, and `useTableParams` |
| `@repo/config`    | `packages/config`   | Shared ESLint (DAG boundaries, capability-slice & pure-model enforcement), Prettier, and `tsconfig` presets                              |

Packages stay strictly entity-agnostic. Anything that knows about a business entity (`transactions`, `payouts`, etc.) lives in `apps/*/src/features/<features>/`.

## Feature Structure

Application workflows live inside `apps/*/src/features/<features>/` using vertical capability slices over domain and API foundations:

```text
src/features/<features>/
├── model/        Core domain types, invariants/policies & shared display dictionaries
├── api/          Wire DTOs, adapters, HttpClient calls, query keys & TanStack Query hooks
├── list/         Browsing, filtering, KPIs, presenter & CSV export
├── detail/       Single-record inspection drawer & lifecycle actions
├── editor/       Create/edit modal, RHF + Zod schema & field-error mapping
├── testing/      Feature-owned MSW fixtures & handlers
├── <features>-view.tsx
└── index.ts      The only file the rest of the app imports
```

## Rules Enforced by ESLint

- **Strict one-way DAG:**
  - `@repo/money`, `@repo/platform`, and `@repo/ui` are leaf packages with zero internal workspace dependencies.
  - `@repo/sdk` depends only on `@repo/platform`.
  - Apps do not import from each other.
- **Feature isolation:** Features import `@repo/*` packages only—never other features, and never surrounding app code (`providers/`, `routes/`, `config/`).
- **Encapsulated entry points:** App code imports a feature solely through `index.ts` (with `testing/*.ts` open for MSW setup and route tests); deep imports into `@repo/*/src/**` are blocked.
- **Presentational purity:** `.tsx` components inside capability slices cannot import TanStack Query, runtime `@repo/sdk` clients/hooks, `api/*`, or `model/*-policy*`, and cannot call `window.confirm`.
- **UI primitive encapsulation:** Only `@repo/ui` imports `react-aria-components`.

## Fintech Conventions

- **Money representation:** Integer minor units paired with an ISO 4217 currency (`@repo/money`); mixed currencies are never summed, compared, or averaged, and splits use largest-remainder allocation.
- **Idempotency-safe retries:** `HttpClient` owns transient retries (`retry: false` in TanStack Query). Safe `GET` calls retry automatically; mutating calls (`POST`/`PATCH`) auto-retry **only** when carrying a deterministic `Idempotency-Key`.
- **Allowlist log redaction:** `@repo/platform`'s `Logger` serializes only allowlisted operational metadata and scrubs PANs, CVVs, CPFs, tokens, emails, and URL query strings.
- **Pagination:** List endpoints return a 0-based `PageResponse<T>`, rendered with `DataGrid`.

## Commands

```bash
pnpm install
pnpm dev
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## Local Mocks

In development apps serve API requests from feature-owned MSW handlers (including payload-fingerprinted idempotency replay and `409` conflict checks). To use a real backend, set `VITE_ENABLE_MOCKS=false` and `VITE_API_BASE_URL` in the app's `.env` (see `.env.example`).
