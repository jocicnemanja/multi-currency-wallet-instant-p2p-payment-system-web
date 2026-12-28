# ADR 0001: Monorepo Architecture & Cohesive Capability Packages (`pnpm` + Turborepo)

- **Status:** Accepted
- **Date:** 2026-12-28
- **Applies to:** Repository-wide (`apps/*`, `packages/*`, root workspace & pipeline configuration)
- **Related:** [ADR 0002: Vertical Capability-Slice Feature Structure & Naming Conventions](./0002-vertical-capability-slice-feature-structure.md)

---

## Context and Problem Statement

A multi-currency wallet and instant P2P payment platform requires at least two distinct web applications:

- **Customer wallet application (`apps/web`):** An internet-facing product optimized for fast load times, strict bundle hygiene, and consumer money workflows.
- **Back-office administration application (`apps/admin-app`):** An internal operations console behind privileged access controls supporting compliance reviews, status transitions, reconciliation, and audit inspection.

Early iterations grouped shared code by technical syntax (`types`, `utils`, `api-client`, `ui`), scattering cohesive concepts (such as `Money` types vs. `Money` runtime invariants, or table state types vs. `useTableParams`) across multiple packages.

We needed an enterprise fintech package topology satisfying four core requirements:

1. **Separate security and deployment boundaries:** Customer and back-office apps ship independent Vite bundles and never import from each other.
2. **Vertical package cohesion (types + invariants + tests together):** Financial primitives (`Money`) never cross boundaries as bare interfaces divorced from their ISO 4217 exponent table and integer minor-unit runtime guards.
3. **Entity-agnostic platform packages, feature-owned domains:** Shared packages stay strictly entity-agnostic. Business domains (`transactions`, future `payouts`, `wallets`, `settlements`) remain self-contained inside `apps/<app>/src/features/<features>/` so customer and back-office workflows never couple prematurely.
4. **Unified toolchain and dependency governance:** React 19, TanStack Query, React Hook Form, Zod, TypeScript, Vite, Vitest, and ESLint remain pinned once via `pnpm` `catalog:`.

---

## Decision Outcome

We organize `packages/*` by **cohesive entity-agnostic capability** in a strict Directed Acyclic Graph enforced by `eslint-plugin-boundaries`:

### 1. Workspace Topology

```text
multi-currency-wallet-instant-p2p-payment-system-web/
├── apps/
│   ├── web/                # @repo/web        — Customer wallet SPA
│   └── admin-app/          # @repo/admin-app  — Back-office admin SPA
│
├── packages/               # Strictly entity-agnostic capability packages
│   ├── money/              # @repo/money      — Zero-dep financial kernel (Money, ISO 4217, allocation, rates, FX)
│   ├── platform/           # @repo/platform   — AppError, allowlist-redacting Logger, dates, env, file & URL helpers
│   ├── sdk/                # @repo/sdk        — Idempotency-safe HttpClient, ApiError, RetryPolicy, pagination, ApiClientProvider
│   ├── ui/                 # @repo/ui         — Design tokens, React Aria primitives, DataGrid & URL table state
│   └── config/             # @repo/config     — Shared ESLint boundaries, Prettier & tsconfig presets
│
├── pnpm-workspace.yaml     # Workspace globs + centralized dependency version catalog
├── turbo.json              # Dependency-aware build, typecheck, lint & test task graph
├── tsconfig.json           # Root TypeScript project references
└── vitest.workspace.ts     # Unified Node (unit/SDK) + JSDOM (UI/routes) test workspace
```

### 2. Strict One-Way Dependency Graph (Enforced by ESLint)

```text
      apps/web             apps/admin-app       (Isolated apps — NO cross-app imports)
          └──────────┬──────────┘
                     ▼
        ┌────────────┼────────────┐
        ▼            ▼            ▼
    @repo/ui     @repo/sdk    @repo/money
   (0 internal       │        (0 internal
      deps)          ▼           deps)
               @repo/platform
                (0 internal
                   deps)
```

Architectural rules. Rules 1–4 are enforced on every `pnpm lint` run; rule 5 is checked in code review:
1. **Zero cross-app coupling:** `apps/web` and `apps/admin-app` cannot import from each other.
2. **Leaf purity:** `@repo/money`, `@repo/platform`, and `@repo/ui` cannot import other internal packages; `@repo/sdk` depends only on `@repo/platform`.
3. **Declared exports only:** Deep imports into `@repo/*/src/**` or `packages/*/src/**` are blocked.
4. **Encapsulated UI primitives:** Only `@repo/ui` may import `react-aria-components`.
5. **Entity-agnostic packages:** Domain entities (`transactions`, `payouts`, etc.) live in `apps/*/src/features/<features>/`, never inside `packages/*`.
