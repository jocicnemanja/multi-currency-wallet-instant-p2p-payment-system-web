# multi-currency-wallet-instant-p2p-payment-system-web

A React 19 + TypeScript monorepo with a customer wallet app and a back-office admin app.

## Why a Monorepo?

Customer wallets (`@repo/web`) and back-office operations (`@repo/admin-app`) require **separate builds, privilege boundaries, and deployments**, yet must never drift on **financial arithmetic, wire pagination/error semantics, or accessible UI primitives**:

- **Independent security & deployment surfaces:** Customer and admin apps ship as isolated Vite bundles so privileged back-office routes and operational controls never leak into the public client bundle.
- **Zero-drift money & transport primitives:** Integer minor-unit `Money` math, ISO 4217 currency exponents, `PageResponse<T>` contracts, `HttpClient` retry/error handling, and `DataGrid` / dialog primitives live once in `@repo/*` packages and are shared directly from TypeScript source (`workspace:*`).
- **Generic packages, isolated business workflows:** Shared packages stay strictly entity-agnostic while domain features live per app (`apps/*/src/features/*`), preventing customer UX and admin workflows (approvals, status transitions, reconciliation) from coupling to each other.
- **Atomic verification & enforced boundaries:** A single `pnpm` `catalog:`, Turborepo task pipeline, and `@repo/config` ESLint boundary graph typecheck, lint, and test cross-package changes across both apps in one pass.

See [ADR 0002: Monorepo Architecture](./docs/adr/0002-monorepo-architecture.md) and [ADR 0001: Vertical Capability-Slice Feature Structure](./docs/adr/0001-vertical-capability-slice-feature-structure.md) for full architectural decisions.

## Packages

| Package            | Path                  | Responsibility                                                                                                      |
| ------------------ | --------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `@repo/web`        | `apps/web`            | Customer app: transaction CRUD, filters, CSV export                                                                 |
| `@repo/admin-app`  | `apps/admin-app`      | Admin app: transaction CRUD plus status transitions                                                                 |
| `@repo/types`      | `packages/types`      | Shared generic contracts with no runtime code: `PageResponse<T>`, `SortState`, `DtoMapper`, `Money`, `SelectOption` |
| `@repo/utils`      | `packages/utils`      | Framework-agnostic helpers: money, date, pagination, URL table params, file download, errors, logging               |
| `@repo/api-client` | `packages/api-client` | `HttpClient`, `ApiError`, retry policy, `ApiClientProvider`                                                         |
| `@repo/ui`         | `packages/ui`         | Design tokens, accessible components (`DataGrid`, `Dialog`, `AppShell`, …), UI hooks                                |
| `@repo/config`     | `packages/config`     | Shared ESLint, Prettier, and `tsconfig` presets                                                                     |

Packages stay generic. Anything that knows about a business entity lives in `apps/*/src/features/<feature>/`.

## Feature structure

Both apps use the same layout. Unit tests sit next to the file they cover; the page-level test sits next to the route in `src/routes/`, because it needs the app's providers.

```text
src/features/<feature>/
├── api/          HTTP calls and query keys; accepts and returns domain types
├── components/   Presentation only: data and callbacks in via props
├── domain/       Pure business rules
├── hooks/        Queries, mutations, forms, and the use-<feature>-page controller
├── mappers/      DTO <-> domain, form <-> domain, and domain -> view model
├── mocks/        MSW handlers and fixtures
├── schemas/      Zod form schemas
├── types/        Wire DTOs (*.dto.ts) and domain types (*.types.ts)
├── <feature>-page.tsx
└── index.ts      The only file the rest of the app imports
```

A feature gets everything app-specific as props. The route reads the locale and time zone from `useAppEnv()` and passes them to the page.

## Rules enforced by ESLint

- Dependencies point one way: apps → `ui`, `api-client` → `utils` → `types`. Apps may use every package.
- Features import packages only: not other features, and not the app around them (`providers/`, `routes/`, `config/`).
- App code imports a feature through its `index.ts`. `mocks/` is the one exception, for the MSW worker and route tests.
- Apps do not import from each other.
- Files in `components/` cannot import queries, mutations, the API client, mappers, domain rules, or DTOs, and cannot call `window.confirm`.
- Only `@repo/ui` imports `react-aria-components`.

## Conventions

- Money is stored as integer minor units with an ISO 4217 currency; different currencies are never summed.
- List endpoints return a 0-based `PageResponse<T>`, rendered with `DataGrid`.
- `HttpClient` owns retries, so TanStack Query's `retry` is disabled.
- Styling uses CSS Modules and the tokens in `packages/ui/src/styles/tokens.css`.

## Commands

```bash
pnpm install
pnpm dev
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## Local mocks

In development both apps serve API requests from MSW. To use a real backend, set `VITE_ENABLE_MOCKS=false` and `VITE_API_BASE_URL` in the app's `.env` (see `.env.example`). Mocks only run in development.
