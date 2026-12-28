# ADR 0002: Monorepo Architecture (`pnpm` Workspaces + Turborepo)

- **Status:** Accepted
- **Date:** 2026-12-28
- **Applies to:** Repository-wide (`apps/*`, `packages/*`, root workspace & pipeline configuration)
- **Related:** [ADR 0001: Vertical Capability-Slice Feature Structure & Naming Conventions](./0001-vertical-capability-slice-feature-structure.md)

---

## Context and Problem Statement

A multi-currency wallet and instant P2P payment platform requires at least two distinct web applications:

- **Customer wallet application (`apps/web`):** An internet-facing product optimized for fast load times, strict bundle size, and streamlined consumer money workflows.
- **Back-office administration application (`apps/admin-app`):** An internal operations console behind privileged access controls supporting compliance reviews, status transitions, reconciliation, and audit inspection.

Despite serving different audiences and security contexts, both applications operate on the **same financial domain and technical invariants**:

1. **Separate security and deployment boundaries:** Customer and back-office surfaces cannot ship as a single SPA bundle without leaking internal admin routes/capabilities into public assets and coupling their release lifecycles.
2. **Zero-drift financial arithmetic and wire contracts:** Money representation (integer minor units + ISO 4217 exponents in `Money`), currency arithmetic and formatting (`addMoney`, `subtractMoney`, `parseMajorToMinor`, `formatCurrency`), 0-based `PageResponse<T>` pagination, URL table query serialization, and `HttpClient` retry/error semantics must behave identically across both apps. Divergent copies risk cent-rounding discrepancies or inconsistent operational views between what a customer sees and what an operator inspects.
3. **Shared design system, divergent business workflows:** Both apps share accessible UI primitives (`DataGrid`, `Dialog`, `ConfirmDialog`, design tokens) built over `react-aria-components`, yet their feature workflows diverge rapidly (e.g., admin-only status state machines and operational controls). We needed a structure that shares generic platform building blocks without prematurely coupling business features across apps.
4. **Unified toolchain and dependency governance:** Keeping React 19, TanStack Query, React Hook Form, Zod, TypeScript, Vite, Vitest, and ESLint synchronized across multiple apps and libraries is error-prone when managed across separate lockfiles and repositories.

---

## Considered Options

### Option A: Single Monolithic SPA (Route-Split `/app` and `/admin`)
Build one Vite application housing both customer and admin routes behind role guards.
- **Rejected:** Couples customer and back-office deployments, expands the public attack surface by bundling privileged back-office UI metadata, and prevents independent CSP, auth, and hosting policies per app.

### Option B: Polyrepo with Versioned Private Packages
Maintain separate Git repositories for `web`, `admin-app`, and shared libraries (`ui`, `api-client`, `utils`, `types`) published to a private npm registry.
- **Rejected:** Turns every shared money helper, `HttpClient` tweak, or `DataGrid` enhancement into a multi-repo release dance (version bump → publish → lockfile PRs across apps). Prevents atomic cross-app refactoring, delays type-error discovery until downstream upgrade PRs, and invites dependency and lint-config drift.

### Option C (Chosen): `pnpm` + Turborepo Monorepo with Source-Level Generic Packages
Colocate independently deployable applications (`apps/*`) and entity-agnostic internal packages (`packages/*`) in one repository, linked via `workspace:*`, governed by a single dependency `catalog:`, and enforced by `eslint-plugin-boundaries`.

---

## Decision Outcome

We adopt **Option C: Monorepo Architecture** powered by **`pnpm` workspaces**, **Turborepo**, **TypeScript Project References**, and **ESLint boundary enforcement**.

### 1. Workspace Topology & Responsibility Split

```text
multi-currency-wallet-instant-p2p-payment-system-web/
├── apps/
│   ├── web/                # @repo/web        — Customer wallet SPA (independent Vite build)
│   └── admin-app/          # @repo/admin-app  — Back-office admin SPA (independent Vite build)
│
├── packages/               # Strictly generic, entity-agnostic platform packages
│   ├── types/              # @repo/types      — Zero-runtime contracts (Money, CurrencyCode, PageResponse<T>)
│   ├── utils/              # @repo/utils      — Pure helpers (minor-unit money math, dates, URL table params, CSV, errors)
│   ├── api-client/         # @repo/api-client — HttpClient, ApiError, retry policy, ApiClientProvider
│   ├── ui/                 # @repo/ui         — Design tokens & accessible components wrapping react-aria-components
│   └── config/             # @repo/config     — Shared ESLint (boundaries + slice rules), Prettier & tsconfig presets
│
├── pnpm-workspace.yaml     # Workspace globs + centralized dependency version catalog
├── turbo.json              # Dependency-aware build, typecheck, lint & test task graph
├── tsconfig.json           # Root TypeScript project references across all apps & packages
└── vitest.workspace.ts     # Unified Node (unit) + JSDOM (UI) test workspace
```

**Core boundary principle:** `packages/*` remain strictly generic. Anything that knows about a domain entity (`Transaction`, `Wallet`, `Settlement`) lives inside `apps/<app>/src/features/<features>/` (structured per [ADR 0001](./0001-vertical-capability-slice-feature-structure.md)).

### 2. Strict One-Way Dependency Graph (Enforced by ESLint)

Dependencies flow strictly downward through a directed acyclic graph enforced in `packages/config/eslint/boundaries.mjs` and `packages/config/eslint/base.mjs`:

```text
      apps/web             apps/admin-app       (Isolated apps — NO cross-app imports)
          └──────────┬──────────┘
                     ▼
        ┌────────────┴────────────┐
        ▼                         ▼
    @repo/ui               @repo/api-client     (UI & transport foundations)
        └────────────┬────────────┘
                     ▼
                @repo/utils                     (Framework-agnostic money, URL, pagination & error helpers)
                     │
                     ▼
                @repo/types                     (Pure TypeScript contracts — zero runtime code)
```

Architectural rules enforced on every `pnpm lint` run:
1. **No cross-app coupling:** `apps/web` and `apps/admin-app` cannot import from each other.
2. **Barrel-only package consumption:** Deep imports into `@repo/*/src/**` or `packages/*/src/**` are blocked; consumers rely solely on each package's `exports` entry points.
3. **Encapsulated third-party UI primitives:** Only `@repo/ui` may import `react-aria-components`, ensuring consistent accessibility and styling contracts across all apps.
4. **Shared feature hygiene:** `@repo/config` applies identical capability-slice and domain-purity rules across applications from a single root `eslint.config.mjs`.

### 3. Key Workspace Mechanics

| Mechanism | Configuration | Architectural Benefit |
| :--- | :--- | :--- |
| **Source-level internal packages** | `"exports": { ".": "./src/index.ts" }` + `"workspace:*"` | Zero intermediate package build step during development; instant Vite HMR and IDE "Go to Definition" across packages |
| **Single Version Policy (`catalog:`)** | `pnpm-workspace.yaml` | Pins one version of React 19, TanStack Query, Zod, Vite, Vitest, and TypeScript workspace-wide, eliminating duplicate React contexts |
| **Task graph & caching** | `turbo.json` | Runs `typecheck`, `lint`, `test`, and `build` in topological order with local/CI task caching |
| **Split test environments** | `vitest.workspace.ts` | Runs pure domain/utility tests in fast `node` workers and `.tsx` component/route tests in `jsdom` from one runner |

---

## Consequences

### Positive
- **Single source of truth for money & transport logic:** Currency minor-unit math, ISO 4217 exponents, error normalization, and retry policies are tested once in `@repo/utils` and `@repo/api-client` and shared verbatim by customer and admin apps.
- **Atomic cross-surface changes:** Changing a shared contract in `@repo/types` or a prop on `DataGrid` in `@repo/ui` is typechecked, linted, and tested across `apps/web` and `apps/admin-app` in the same commit before merge.
- **Independent production artifacts:** Each app in `apps/*` compiles to its own isolated Vite production bundle (`dist/`), preserving strict security and deployment separation between public customers and internal operators.
- **Zero-drift developer experience:** New apps or packages inherit TypeScript strictness, formatting, and architectural ESLint boundaries immediately via `@repo/config`.

### Trade-offs / Constraints
- **Guard against premature feature sharing:** Because sharing code in a monorepo is frictionless, engineers might be tempted to extract shared business-entity packages (`@repo/transactions`) too early. We intentionally forbid entity logic in `packages/*` so customer and back-office workflows can evolve independently without conditional prop sprawl.
- **Workspace-wide contract discipline:** Breaking changes to `@repo/*` exports require updating both `apps/web` and `apps/admin-app` in the same pull request. We treat this immediate visibility as a safety feature rather than deferring breakage to downstream upgrade PRs.
- **CI scaling requires task filtering/caching:** As more apps and features are added, CI pipelines should rely on Turborepo caching (and `turbo run ... --filter` when appropriate) to keep feedback loops fast.
