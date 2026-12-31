---
name: feature-coding-guide
description: >-
  Architecture and step-by-step implementation guide for building features in
  apps/web and apps/admin-app using vertical capability slices (ADR 0002) and
  route-level lazy loading (ADR 0003). Use when designing, scaffolding, or
  implementing a new feature or extending an existing feature slice.
---

# Feature Coding Guide

Canonical blueprint for implementing business features in `apps/*`, aligned with
[ADR 0001](../../../docs/adr/0001-monorepo-architecture.md),
[ADR 0002](../../../docs/adr/0002-vertical-capability-slice-feature-structure.md),
and [ADR 0003](../../../docs/adr/0003-route-level-lazy-loading-and-code-splitting.md).

Reference implementation: `apps/admin-app/src/features/transactions/`.

## 1. Decide Where Code Belongs

- **`packages/*`**: Strictly entity-agnostic capabilities only (`@repo/money`,
  `@repo/platform`, `@repo/sdk`, `@repo/ui`, `@repo/config`).
- **`apps/<app>/src/features/<features>/`**: Every business domain
  (`transactions`, `wallets`, `payouts`, `settlements`, `disputes`, etc.).
  Duplicate domain models intentionally between `apps/web` and `apps/admin-app`
  rather than leaking entities into `packages/*`.

## 2. Canonical Feature Layout (Vertical Capability Slices)

```text
src/features/<features>/
├── model/                           # Pure domain foundation (no React, UI, or HTTP)
│   ├── <entity>.ts                  # Entities, readonly const tuples/unions, query & input types
│   ├── <entity>-policy.ts           # Type guards, state machines, per-currency aggregations
│   ├── <entity>-policy.test.ts
│   └── <entity>-display.ts          # Enum -> human label & @repo/ui Tone dictionaries
├── api/                             # Wire transport & TanStack Query cache layer
│   ├── <entity>-contracts.ts        # Untrusted snake_case wire DTOs
│   ├── <entity>-adapter.ts          # Wire DTO <-> domain mapping & query sanitization
│   ├── <entity>-adapter.test.ts
│   ├── <entity>-client.ts           # Pure @repo/sdk HttpClient functions
│   ├── <entity>-client.test.ts
│   ├── <entity>-keys.ts             # TanStack Query key factory (all, lists, list, details, detail)
│   ├── <entity>-queries.ts          # useQuery hooks
│   └── <entity>-mutations.ts        # useMutation hooks with cache update & invalidation
├── list/                            # Capability: browsing, filtering, KPIs & export
│   ├── use-<entity>-list.ts         # useTableParams, list query, row actions, CSV export
│   ├── <entity>-list-presenter.ts   # Row & KPI view-models (*RowView), defaults, filter options
│   ├── <entity>-list-presenter.test.ts
│   ├── <entity>-csv.ts              # CSV serializer built on @repo/platform serializeCsv
│   ├── <entity>-csv.test.ts
│   ├── <entity>-kpi-strip.tsx       # Pure presentational KPI cards
│   ├── <entity>-filter-bar.tsx      # Pure presentational filter toolbar
│   ├── <entity>-table-columns.tsx   # @repo/ui DataGrid column definitions
│   └── <entity>-list.module.css
├── detail/                          # Capability: single-record inspection & lifecycle actions
│   ├── use-<entity>-detail.ts       # Active ID, detail query, status action & delete confirm
│   ├── <entity>-detail-presenter.ts # Dedicated *DetailView (decoupled from *RowView)
│   └── <entity>-detail-drawer.tsx   # Pure presentational @repo/ui Drawer
├── editor/                          # Capability: create & edit workflow
│   ├── use-<entity>-editor.ts       # Modal state, RHF + Zod, idempotencyKey, discard guard
│   ├── <entity>-editor-schema.ts    # Zod schema & inferred form values
│   ├── <entity>-editor-schema.test.ts
│   ├── <entity>-editor-mapper.ts    # Domain <-> form values, select options, server field errors
│   ├── <entity>-editor-mapper.test.ts
│   └── <entity>-editor-modal.tsx    # Pure presentational @repo/ui Dialog form
├── testing/                         # Feature-owned MSW fixtures & handlers
│   ├── <entity>-fixtures.ts
│   └── <entity>-handlers.ts
├── <features>-view.tsx              # Thin composition root wiring slices together
├── <features>-view.module.css
└── index.ts                         # Public barrel (exports <Features>View only)
```

Omit slices a feature does not need (for example, a read-only view only needs
`model/`, `api/`, `list/`, and optionally `detail/`). If you introduce a new
recurring capability slice name (e.g., `approval/` or `reconciliation/`),
register it in `CAPABILITY_SLICES` inside `packages/config/eslint/base.mjs`.

## 3. Layer Rules (Enforced by ESLint)

Dependencies inside a feature point strictly **downward**, never sideways:

```text
index.ts -> <features>-view.tsx -> [ list/ | detail/ | editor/ ] -> api/ -> model/
```

1. **`model/` is pure**: Cannot import `react`, `react-dom`, `@repo/ui`, runtime
   `@repo/sdk`, `@tanstack/react-query`, `api/`, `testing/`, or any capability
   slice.
2. **`api/` points downward only**: Imports only `model/` and `@repo/*`, never
   capability slices or `<features>-view.tsx`.
3. **Capability slices are isolated**: `list/`, `detail/`, and `editor/` never
   import from each other (static or dynamic `import()`). Coordinate them via
   callbacks passed through `<features>-view.tsx` (e.g., `onEdit: editor.openEdit`).
4. **Pure presentational `.tsx` components**: `.tsx` files inside capability
   slices receive formatted view-models and callbacks via props. They cannot
   import `@tanstack/react-query`, runtime `@repo/sdk`, `api/*`, or
   `model/*-policy*`, and cannot call `window.confirm`.
5. **No upward imports**: No layer may import `<features>-view.tsx` or `index.ts`.

## 4. Implementation Checklist per Layer

1. **`model/`**:
   - Define `readonly` domain types using `Money` / `CurrencyCode` from `@repo/money`
     and `IsoDateString` / `IsoTimestampString` from `@repo/platform`.
   - Put invariants, type guards, status transitions, and per-currency summaries
     in `<entity>-policy.ts` with unit tests in `<entity>-policy.test.ts`.
   - Put shared enum labels and `Tone` maps in `<entity>-display.ts`.
2. **`api/`**:
   - Define untrusted wire DTOs in `<entity>-contracts.ts` and validate/map them
     in `<entity>-adapter.ts` (with unit tests).
   - Implement transport functions in `<entity>-client.ts` taking `HttpClient`.
     Require `idempotencyKey` on create/retryable mutations.
   - Define a hierarchical key factory in `<entity>-keys.ts`, query hooks in
     `<entity>-queries.ts`, and mutations in `<entity>-mutations.ts` (update
     detail cache via `setQueryData`/`removeQueries` and invalidate `lists()`).
3. **Capability slices (`list/`, `detail/`, `editor/`)**:
   - `list/`: Use `useTableParams` from `@repo/ui` for URL-synced pagination,
     sorting, and filters. Build dedicated `*RowView` objects in the presenter.
   - `detail/`: Keep a separate `*DetailView` presenter; confirm destructive
     actions through `@repo/ui` `ConfirmDialog` state returned by the hook.
   - `editor/`: Model modal state as a discriminated union
     (`closed | create | edit`) with `idempotencyKey: crypto.randomUUID()` on
     `create`, validate with `zodResolver`, guard dirty closes with
     `ConfirmDialog`, and map `ApiError.fieldErrors` via `form.setError`.
4. **`testing/` & MSW**:
   - Provide deterministic synthetic fixtures in `<entity>-fixtures.ts` and
     stateful MSW handlers in `<entity>-handlers.ts` (including idempotency
     replay and `409` payload-mismatch conflict handling where applicable).
   - Register the handlers in `apps/<app>/src/mocks/browser.ts` (loaded only
     under `import.meta.env.DEV`).
5. **Composition (`<features>-view.tsx` & `index.ts`)**:
   - Compose slice hooks and presentational components cleanly; memoize
     `DataGrid` columns with `useMemo`.
   - Export only `<Features>View` from `index.ts`.

## 5. Route Wiring & Lazy Loading (ADR 0003)

Every top-level feature is code-split at the route boundary:

1. Create `apps/<app>/src/routes/<feature>-route.tsx` exporting a named
   `Component` that reads app context (e.g., `useAppEnv()`) and renders
   `<FeaturesView />` imported from `../features/<features>`.
2. Register `load<Feature>Route` and silent `prefetch<Feature>Route`
   (`.catch(() => undefined)`) in `apps/<app>/src/routes/route-modules.ts`.
3. Add `{ path: '<feature>', lazy: load<Feature>Route }` to
   `apps/<app>/src/routes/app-routes.tsx` (keeps route config testable with
   `createMemoryRouter`).
4. Wire `onPrefetch: prefetch<Feature>Route` into the navigation item in
   `apps/<app>/src/layouts/root-layout.tsx`.
5. Add a route integration test in `apps/<app>/src/routes/<feature>-route.test.tsx`
   using `MemoryRouter`, `AppProviders`, and MSW `setupServer`.
