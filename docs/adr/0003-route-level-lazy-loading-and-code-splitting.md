# ADR 0003: Route-Level Lazy Loading, Intent Prefetching & Bundle Splitting Strategy

- **Status:** Accepted
- **Date:** 2026-12-29
- **Applies to:** `apps/*/src/routes/*`, `apps/*/src/layouts/*`, `apps/*/src/providers/*`, `apps/*/vite.config.ts`, `packages/ui/src/components/app-shell/*`
- **Related:** [ADR 0001: Monorepo Architecture & Cohesive Capability Packages](./0001-monorepo-architecture.md), [ADR 0002: Vertical Capability-Slice Feature Structure & Naming Conventions](./0002-vertical-capability-slice-feature-structure.md)

---

## Context and Problem Statement

As the customer wallet (`apps/web`) and back-office console (`apps/admin-app`) expand across financial domains (`overview`, `transactions`, and upcoming `wallets`, `payouts`, `settlements`, `disputes`, `audit-logs`), initial startup payload must remain bounded regardless of total feature count. Operators opening one workspace should never pay the download, parse, and compile cost of unrelated domains' schemas, presenters, CSV serializers, and forms upfront.

At the same time, production code splitting in long-lived financial workspaces must solve four operational concerns together:

1. **Zero-lag transitions for both mouse and keyboard operators** rather than waiting for `click` to start fetching chunks.
2. **Graceful recovery from stale-deployment chunk errors (`ChunkLoadError`)** when an open browser tab requests an old content-hashed asset invalidated by a new rollout.
3. **Complete stripping of dev-only instrumentation** (MSW mocks and TanStack Query Devtools) from production builds.
4. **Long-term vendor cache stability and linted `import()` boundaries** so feature releases neither bust framework caches nor violate feature encapsulation.

---

## Decision Outcome

We standardize on **React Router Data-Router `lazy` route modules** paired with **centralized intent prefetching**, **chunk-aware `RouteErrorBoundary` recovery**, **`import.meta.env.DEV`-gated dynamic imports**, and **deterministic Vite vendor chunking**.

### 1. Canonical File & Bundle Topology

```text
apps/<app>/
├── vite.config.ts                          # Consumes shared @repo/config/vite preset (vendor-react, vendor-query, vendor-aria)
└── src/
    ├── main.tsx                            # DEV-gated await import('./mocks/browser') before app mount
    ├── providers/
    │   └── app-providers.tsx               # DEV-gated React.lazy() for @tanstack/react-query-devtools
    ├── layouts/
    │   └── root-layout.tsx                 # Binds route prefetchers to @repo/ui AppShell nav items
    └── routes/
        ├── router.tsx                      # Browser entrypoint: createBrowserRouter(appRoutes)
        ├── app-routes.tsx                  # Pure RouteObject[] tree (shared with createMemoryRouter tests)
        ├── route-modules.ts                # Single source of dynamic import() loaders & safe prefetch helpers
        ├── route-loading-fallback.tsx      # Accessible hydrateFallbackElement (role="status")
        ├── route-error-boundary.tsx        # Detects stale-deploy chunk errors -> "Update available" reload prompt
        ├── overview-route.tsx              # Async chunk boundary -> exports named `Component`
        └── transactions-route.tsx          # Async chunk boundary -> exports named `Component`
```

At build and runtime, code splits cleanly along architectural boundaries:

```text
Initial Entry Load (Eager)                         Async Route Chunks (Loaded on Match or Prefetch)
┌──────────────────────────────────────────┐       ┌──────────────────────────────────────────────┐
│ vendor-react / vendor-query / vendor-aria│       │ overview-route.[hash].js                     │
│ @repo/platform + @repo/sdk + AppShell    │──────▶│   └── features/overview/index.ts             │
│ AppProviders + RootLayout + appRoutes    │       ├──────────────────────────────────────────────┤
└──────────────────────────────────────────┘       │ transactions-route.[hash].js                 │
                                                   │   └── features/transactions/index.ts         │
Dev-Only Chunks (Tree-shaken in PROD)              │       (model + api + list + detail + editor) │
┌──────────────────────────────────────────┐       └──────────────────────────────────────────────┘
│ mocks/browser + @tanstack/query-devtools │
└──────────────────────────────────────────┘
```

### 2. Route-Module & Router Mechanics

#### A. Thin `lazy` Route Modules Exporting `Component`
Each top-level route lives in `src/routes/<feature>-route.tsx` and satisfies React Router's `RouteObject.lazy` module contract by exporting a named `Component`. Route files remain thin glue between app context (`useAppEnv`, `useNavigate`) and the feature's public barrel (`features/<features>/index.ts`):

```tsx
// src/routes/transactions-route.tsx
export function Component(): ReactElement {
  const { defaultLocale, defaultTimeZone } = useAppEnv();
  return <TransactionsView locale={defaultLocale} timeZone={defaultTimeZone} />;
}
```

Because React Router owns the `lazy` promise directly in the data-router lifecycle:
- **Initial hydration:** The root shell (`<RootLayout />`) renders immediately and displays `hydrateFallbackElement: <RouteLoadingFallback />` (`role="status"`, `aria-live="polite"`) while the initial matched route chunk resolves.
- **In-app transitions:** React Router resolves the target route module before committing the view swap, avoiding jarring blank-screen flashes between workspaces.
- **Testable route graph:** `src/routes/app-routes.tsx` exports the pure `RouteObject[]` array separately from `createBrowserRouter(appRoutes)` in `router.tsx`, allowing `router.test.tsx` to test real dynamic-import navigation and chunk failure recovery inside `createMemoryRouter(appRoutes)`.

#### B. Centralized Loaders & Pointer + Keyboard Intent Prefetching
All route dynamic `import()` calls live in one file (`src/routes/route-modules.ts`), exposing both the router loader and a silent fire-and-forget prefetcher:

```ts
// src/routes/route-modules.ts
export const loadOverviewRoute = () => import('./overview-route');
export const loadTransactionsRoute = () => import('./transactions-route');

export function prefetchOverviewRoute(): void {
  void loadOverviewRoute().catch(() => undefined);
}

export function prefetchTransactionsRoute(): void {
  void loadTransactionsRoute().catch(() => undefined);
}
```

- **Why `.catch(() => undefined)` on prefetch:** Speculative hover or focus events during transient connectivity drops must never emit unhandled promise rejections. If the chunk genuinely fails when the user commits navigation, React Router catches the rejected `load*Route()` call and delegates to `RouteErrorBoundary`.
- **Pointer and keyboard parity:** `@repo/ui`'s `AppShellNavItem` accepts `onPrefetch?: () => void` and binds it to **both** `onMouseEnter` and `onFocus` on `<NavLink>`, warming the browser module cache whether the operator hovers with a mouse or tabs across the header.

#### C. Stale-Deployment Chunk Recovery (`RouteErrorBoundary`)
When a new production build replaces hashed chunk assets while an operator has an older session open, navigating to an unvisited route fails at the module loader layer. `RouteErrorBoundary` inspects `useRouteError()` via `isChunkLoadError(error)`, matching `error.name === 'ChunkLoadError'` and cross-engine dynamic-import failure signatures:

- Chromium: `Failed to fetch dynamically imported module`
- Safari / WebKit: `Importing a module script failed`
- Firefox: `error loading dynamically imported module`
- Vite CSS preloader: `Unable to preload CSS`

When matched, `RouteErrorBoundary` replaces generic crash copy with an accessible `role="alert"` **"Update available"** card and a **Reload page** action (`window.location.reload()`) so the browser fetches the updated HTML entrypoint and chunk manifest cleanly.

#### D. Zero-Cost Dev Instrumentation (`import.meta.env.DEV`)
Development utilities are strictly isolated behind `import.meta.env.DEV` dynamic imports so Vite/Rollup dead-code elimination removes them completely from production builds:

- **MSW mock worker (`src/main.tsx`):** Loaded via `await import('./mocks/browser')` inside `if (import.meta.env.DEV && env.enableMocks)` prior to `createRoot(...).render(...)`, keeping mock handlers and synthetic fixtures out of production assets.
- **TanStack Query Devtools (`src/providers/app-providers.tsx`):** Guarded via `import.meta.env.DEV ? lazy(() => import('@tanstack/react-query-devtools')...) : null` inside `<Suspense fallback={null}>`.

#### E. Deterministic Vendor Chunking & ESLint Boundary Alignment
`@repo/config/vite` (`createReactViteConfig`, consumed by every `apps/*/vite.config.ts`) partitions third-party runtime dependencies into stable `manualChunks` groups while leaving feature chunks to Rollup's natural dynamic-import graph:

| Chunk | Included Packages | Caching Rationale |
| :--- | :--- | :--- |
| `vendor-react` | `react`, `react-dom`, `react-router`, `scheduler` | Core UI & routing runtime; changes rarely across releases |
| `vendor-query` | `@tanstack/react-query` | Async server-state engine shared by all features |
| `vendor-aria` | `react-aria-components`, `@react-aria/*`, `@react-stately/*`, `@react-types/*`, `@internationalized/*` | Accessible design-system primitives backing `@repo/ui` |
| `<feature>-route` | `routes/<feature>-route.tsx` + `features/<features>/*` | Isolated per domain; invalidated only when that domain changes |

Because ADR 0002 forbids cross-feature imports and `@repo/config` configures `eslint-plugin-boundaries` with `'boundaries/dependency-nodes': ['import', 'dynamic-import', 'export']`, dynamic `import()` edges are policed identically to static imports—preventing hidden shared feature chunks or circular split points.

#### F. Intra-Feature Splitting Boundary
- **Default unit of lazy loading is the route (= one business feature).** Within a feature, standard capability slices (`list/`, `detail/`, `editor/`) stay bundled in the same route chunk so opening a detail drawer or create/edit modal is instant and free of nested spinner waterfalls.
- **Intra-feature `React.lazy()`** is used only for heavy, low-frequency third-party sub-dependencies (e.g., rich charting engines, PDF viewers, or large diff visualizers) behind a localized `<Suspense>` fallback.

---

### Alternatives Briefly Considered

- **Eager static route imports:** Rejected because initial JS download and parse cost grows linearly as operational features accumulate.
- **Manual `React.lazy()` + `<Suspense>` wrappers per route `element`:** Set aside in favor of React Router `RouteObject.lazy`, which natively coordinates chunk loading, `hydrateFallbackElement`, `RouteErrorBoundary`, and future route loaders/actions within the router lifecycle without repetitive `<Suspense>` boilerplate.

---

## Consequences

### Positive
- **Constant-size initial bundle:** Startup payload stays bounded to vendor chunks, `@repo/ui` shell primitives, providers, and the single active route chunk as new financial domains are added.
- **Sub-frame perceived navigation:** Mouse hover and keyboard focus prefetch target chunks ahead of click/Enter.
- **Self-healing across deployments:** Stale chunk hashes trigger a clear `"Update available"` reload prompt rather than broken screens.
- **High HTTP cache retention & clean prod builds:** Routine feature releases preserve cached `vendor-*` assets, and dev mocks/devtools never ship to production.

### Trade-offs / Constraints
- **Rolling-deploy asset retention:** Alongside `RouteErrorBoundary` recovery, CDN/static hosting should retain the previous deployment's immutable `/assets/*` files during rollout windows to minimize reload prompts for active operator tabs.
- **Progressive parity across apps:** Both `apps/admin-app` and `apps/web` share deterministic vendor chunking via `@repo/config/vite`; as `apps/web` expands beyond its initial lazy `dashboard-route`, it should adopt the full `app-routes.tsx` + `route-modules.ts` + `isChunkLoadError` setup established in `apps/admin-app`.
