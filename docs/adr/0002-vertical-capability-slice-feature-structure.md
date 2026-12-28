# ADR 0002: Vertical Capability-Slice Feature Structure & Naming Conventions

- **Status:** Accepted
- **Date:** 2026-12-28
- **Applies to:** `apps/admin-app/src/features/*` (and reference blueprint for enterprise features across the monorepo)
- **Related:** [ADR 0001: Monorepo Architecture & Cohesive Capability Packages](./0001-monorepo-architecture.md)

---

## Context and Problem Statement

In an enterprise financial back-office application (`transactions`, `wallets`, `settlements`, `disputes`, `users`, `audit-logs`), each feature starts with list/detail/CRUD workflows and expands over time to support approvals, bulk exports, status state machines, reconciliation drawers, and audit timelines.

Previously, each feature was split into **8 technical micro-folders**:

```text
features/<feature>/
  api/  components/  domain/  hooks/  mappers/  mocks/  schemas/  types/
```

As features grew, four structural problems emerged:

1. **Low cohesion ("shotgun surgery" per change):** Code that changes together was scattered across 4–5 folders. Modifying the create/edit form required touching `schemas/`, `mappers/`, `hooks/`, `components/`, and `types/`. Adding an API endpoint required touching `types/`, `mappers/`, `api/`, and `hooks/`.
2. **Ambiguous technical buckets:**
   - `hooks/` mixed server-state data access (`useQuery` / `useMutation`) with form state (`react-hook-form`) and a monolithic `use-<feature>-page` god-hook.
   - `mappers/` grouped three unrelated responsibilities together: wire DTO serialization, form field mapping, and UI presentation formatting.
3. **Blurred Domain vs. UI boundaries:**
   - Domain types (`*.types.ts`) and rules (`*.rules.ts`) mixed pure financial invariants (currency totals, status transition guards) with UI badge tones, table pagination defaults, and CSV export formatting.
   - Table rows and detail drawers shared a single bloated view-model (`TransactionRowView`), coupling compact grid columns to detail-only inspection fields.
4. **Inconsistent naming & symbol collisions:**
   - Filenames mixed dot-role suffixes (`transaction.rules.ts`), hyphen-dot hybrids (`transaction-form.mapper.ts`), singular kebab-case (`transaction-filters.tsx`), and plural kebab-case (`transactions-page.tsx`).
   - Generic names caused collisions between TypeScript types and React components (e.g., `TransactionFilters` type vs. `TransactionFilters` component).

We needed a repeatable, high-cohesion folder and naming standard enforced automatically by ESLint.

---

## Considered Options

### Option A: Keep 8 Technical Micro-Folders
Organize every file strictly by technical artifact (`hooks/`, `mappers/`, `schemas/`, `components/`, `types/`, `domain/`, `api/`, `mocks/`).
- **Rejected:** Scales poorly as capabilities multiply; forces unrelated mappers, hooks, and view-models into the same folders and encourages monolithic page hooks.

### Option B: 4 Horizontal Layers (`model/`, `api/`, `ui/`, `testing/`)
Collapse the 8 folders into 4 horizontal layers inspired by Feature-Sliced Design.
- **Pros:** Separates server state (`api/`), pure domain (`model/`), and presentation (`ui/`).
- **Cons:** Once an admin module has 4–6 workflows (table + filters + bulk export + detail drawer + editor modal + approval flow), `ui/` becomes a crowded catch-all folder unless sub-sliced anyway.

### Option C (Chosen): Vertical Capability Slices over Shared Foundations (`model/`, `api/` + capability slices)
Keep **two shared horizontal foundations** inside the feature (`model/` and `api/`), and slice all user-facing workflows **vertically by capability** (`list/`, `detail/`, `editor/`, and future slices such as `approval/` or `reconciliation/`), composed at the feature root (`<features>-view.tsx`).

---

## Decision Outcome

We adopt **Option C: Vertical Capability Slices** with standardized **pure kebab-case** naming and **ESLint boundary enforcement**.

### 1. Canonical Feature Layout

```text
src/features/<features>/                    # Plural feature directory (e.g., transactions)
├── model/                                  # Pure domain foundation (zero React, HTTP, or CSS)
│   ├── <entity>.ts                         # Core entity, enums, filter criteria, query & input types
│   ├── <entity>-policy.ts                  # Business invariants, type guards, status state machine
│   ├── <entity>-policy.test.ts
│   └── <entity>-display.ts                 # Shared enum -> human label & badge tone dictionaries
│
├── api/                                    # Server communication & TanStack Query cache foundation
│   ├── <entity>-contracts.ts               # Wire DTOs (snake_case, untrusted server payloads)
│   ├── <entity>-adapter.ts                 # Wire DTO <-> Domain entity mapping & URL query sanitization
│   ├── <entity>-adapter.test.ts
│   ├── <entity>-client.ts                  # Pure HttpClient functions built on @repo/sdk
│   ├── <entity>-client.test.ts
│   ├── <entity>-keys.ts                    # TanStack Query key factory
│   ├── <entity>-queries.ts                 # useQuery hooks
│   └── <entity>-mutations.ts               # useMutation hooks & cache invalidation
│
├── list/                                   # Capability: Browsing, filtering, KPIs & bulk export
│   ├── use-<entity>-list.ts                # URL table state, list query, row actions, CSV export
│   ├── <entity>-list-presenter.ts          # Row & summary view-models, table defaults, filter options
│   ├── <entity>-list-presenter.test.ts
│   ├── <entity>-csv.ts                     # CSV serializer
│   ├── <entity>-csv.test.ts
│   ├── <entity>-kpi-strip.tsx              # Pure presentational KPI cards
│   ├── <entity>-filter-bar.tsx             # Pure presentational search & filter toolbar
│   ├── <entity>-table-columns.tsx          # DataGrid column definitions
│   └── <entity>-list.module.css            # Colocated styles for the list slice
│
├── detail/                                 # Capability: Single-record inspection & lifecycle actions
│   ├── use-<entity>-detail.ts              # Active ID, detail query, status action & delete confirmation
│   ├── <entity>-detail-presenter.ts        # Dedicated DetailView formatter (decoupled from table rows)
│   └── <entity>-detail-drawer.tsx          # Pure presentational slide-over drawer
│
├── editor/                                 # Capability: Create & edit workflow
│   ├── use-<entity>-editor.ts              # Modal state, RHF + Zod, idempotency key, discard guard
│   ├── <entity>-editor-schema.ts           # Zod schema & inferred form values
│   ├── <entity>-editor-schema.test.ts
│   ├── <entity>-editor-mapper.ts           # Domain <-> form values, select options & wire field-error translation
│   ├── <entity>-editor-mapper.test.ts
│   └── <entity>-editor-modal.tsx           # Pure presentational dialog form
│
├── testing/                                # MSW fixtures & request handlers
│   ├── <entity>-fixtures.ts
│   └── <entity>-handlers.ts
│
├── <features>-view.tsx                     # Thin composition root wiring capability slices together
├── <features>-view.module.css              # Top-level view layout only
└── index.ts                                # Public barrel export (<Features>View)
```

### 2. Dependency & Boundary Rules (Enforced by ESLint)

Dependencies inside a feature point strictly **downward** and **never sideways**:

```text
          index.ts
             │
     <features>-view.tsx         (Composes capability slices)
      ┌──────┼──────┐
      ▼      ▼      ▼
    list/  detail/ editor/       (Independent vertical slices — NO cross-imports)
      └──────┼──────┘
             ▼
           api/                  (Depends only on model/ and @repo/* packages)
             │
             ▼
          model/                 (Pure domain — depends only on @repo/money, @repo/platform, and @repo/sdk types)
```

These rules are enforced in `packages/config/eslint/base.mjs` and `packages/config/eslint/boundaries.mjs`:
1. **Encapsulated feature entry point:** External app code (`routes/`, `layouts/`) may only import from `features/<features>/index.ts` (with `testing/*.ts` explicitly opened for MSW setup and route integration tests).
2. **Pure `model/` layer:** Files in `model/` cannot import `react`, `react-dom`, `@repo/ui`, runtime `@repo/sdk` values, `@tanstack/react-query`, or any sibling folder (`api/`, `list/`, `detail/`, `editor/`, `testing/`).
3. **Capability-slice isolation:** `list/`, `detail/`, and `editor/` cannot import from each other. Each owns its own tailored view-model (`TransactionRowView` vs. `TransactionDetailView`) and colocated CSS Module. Shared coordination happens via callbacks/props in `<features>-view.tsx`.
4. **Pure presentational `.tsx` components:** `.tsx` files inside capability slices receive formatted data and callbacks via props; they cannot import `@tanstack/react-query`, runtime `@repo/sdk` functions/hooks, `api/*`, or `model/*-policy*`, and cannot call `window.confirm`.
5. **Downward-only `api/` layer:** Files in `api/` cannot import `list/`, `detail/`, or `editor/`.
6. **No imports back to the feature root:** `model/`, `api/`, and the capability slices cannot import `<features>-view.tsx` or the feature's `index.ts`.
7. **Feature isolation:** A feature may import only its own files and `@repo/*` packages, never another feature or the surrounding app code (`providers/`, `routes/`, `config/`).

Rules 2–7 also apply to dynamic `import()`.

### 3. Standardized Naming Rules

| Artifact | Convention | Example | Rationale |
| :--- | :--- | :--- | :--- |
| **Feature folder** | Plural kebab-case | `features/transactions/` | Matches REST collection & route segments |
| **Root view** | Plural `<features>-view.tsx` | `transactions-view.tsx` | Distinguishes feature view from `routes/*-route.tsx` |
| **Slice files** | Singular `<entity>-<role>.ts(x)` | `transaction-policy.ts` | Instant `Ctrl+P` fuzzy search across 15+ features |
| **Dot suffixes** | Reserved for `.test.ts(x)` & `.module.css` | `transaction-adapter.test.ts` | Eliminates mixed `.mapper.ts` / `-form.mapper.ts` hybrids |
| **UI vs. Type names** | Concrete widget suffix vs. `-Criteria` / `-Query` | `TransactionFilterBar` vs. `TransactionFilterCriteria` | Prevents component/type identifier collisions |
| **Role vocabulary** | `contracts`, `adapter`, `client`, `policy`, `presenter` | `transaction-adapter.ts`, `transaction-list-presenter.ts` | Names the exact architectural responsibility rather than generic `mapper` or `rules` |

---

## Consequences

### Positive
- **High local cohesion:** Working on the form editor, CSV export, or detail drawer happens inside a single folder where the hook, presenter/mapper, schema, styles, component, and unit tests sit side by side.
- **Zero god-hooks:** Page state splits naturally into focused slice controllers (`useTransactionList`, `useTransactionDetail`, `useTransactionEditor`), keeping `<features>-view.tsx` declarative and easy to scan.
- **Additive scalability:** Adding a new enterprise workflow (e.g., `reconciliation/` or `bulk-approval/`) means adding one new folder and composing it in `<features>-view.tsx` without modifying existing slice internals.
- **Self-policing architecture:** Regressions (such as importing API hooks directly into `.tsx` components or coupling `detail/` to `list/`) fail `pnpm lint` immediately.

### Trade-offs / Constraints
- **Intentional view-model separation:** `list/` and `detail/` each define their own presenter (`*RowView` vs. `*DetailView`) rather than sharing a single catch-all UI object. Shared enum labels and tones live in `model/<entity>-display.ts` so display strings are never duplicated.
- **New capability slices must register with ESLint if non-standard:** Standard slice names (`list`, `detail`, `editor`) are automatically covered by `capabilitySliceConfigs` in `@repo/config/eslint/base.mjs`; if new recurring slice categories (e.g., `approval`) are introduced across features, add them to `CAPABILITY_SLICES` in `base.mjs`.
