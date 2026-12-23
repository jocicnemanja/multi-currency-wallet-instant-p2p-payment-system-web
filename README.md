# multi-currency-wallet-instant-p2p-payment-system-web

A production-ready React 19 + TypeScript monorepo foundation structured around Juntao Qiu's frontend architecture principles and the **CCDAO Framework** (Collect Constraints, Component & Interaction Structure, Data & State Modeling, API & Synchronization Design, Optimization/Operation/Observability).

## Package Map

| Package | Path | Responsibility |
| --- | --- | --- |
| `@repo/web` | `apps/web` | App shell, Zod env validation, providers, React Router v7 lazy routes, MSW bootstrap |
| `@repo/feature-finance` | `packages/features/finance` | Vertical domain slice (`transactions/`) with layered separation and MSW handlers |
| `@repo/ui` | `packages/ui` | Pure CSS design tokens (`primitive` → `semantic` → `component`), CSS Modules, React Aria compound primitives, headless UI hooks |
| `@repo/api-client` | `packages/api-client` | Dependency-injected `HttpClient`, `ApiError`, cancellation, bounded retry policy, `Idempotency-Key` support, React context provider |
| `@repo/utils` | `packages/utils` | Pure, framework-agnostic utilities (`collection/`, `money/`, `date/`, `url/`, `error/`, `telemetry/`) |
| `@repo/config` | `packages/config` | Shared ESLint (with `eslint-plugin-boundaries`), Prettier, and `tsconfig` presets |

## Architectural Rules

- **Dependency direction** (enforced by `eslint-plugin-boundaries` and strict `package.json` `"exports"`):
  `apps/web` → `packages/features/*` → `@repo/ui`, `@repo/api-client`, `@repo/utils`
- **No cross-feature imports** between packages in `packages/features/*`.
- **React Aria encapsulation**: only `@repo/ui` may import from `react-aria-components`.
- **Layered feature structure**:
  - `components/` — pure presentation and composition
  - `hooks/` — headless state orchestration (TanStack Query, React Router search params, React Hook Form + Zod)
  - `schemas/`, `mappers/`, `utils/` — pure TypeScript (zero React imports, unit-tested in Node)
  - `services/` — thin HTTP gateway over `@repo/api-client`
- **Money precision**: integer minor units (`{ amountMinor: number; currency: CurrencyCode }`) with string-safe parsing.
- **Styling**: pure CSS custom properties with `[data-theme="light" | "dark"]` + CSS Modules only.

## Common Commands

```bash
pnpm install
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm dev
```

## Local Mocking (MSW)

`apps/web/public/mockServiceWorker.js` is initialized for dev mode. Set `VITE_ENABLE_MOCKS=true` in `apps/web/.env` (see `apps/web/.env.example`) to serve deterministic mock data from `@repo/feature-finance`.
