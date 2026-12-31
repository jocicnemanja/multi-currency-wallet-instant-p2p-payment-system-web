# ADR 0004: Multi-Model AI Feature Development Workflow & Workspace Skills

- **Status:** Accepted
- **Date:** 2026-12-30
- **Applies to:** `.agents/skills/*`, `.github/workflows/carbon-review.yml`, and AI-assisted feature delivery across `apps/*` and `packages/*`
- **Related:** [ADR 0001: Monorepo Architecture & Cohesive Capability Packages](./0001-monorepo-architecture.md), [ADR 0002: Vertical Capability-Slice Feature Structure & Naming Conventions](./0002-vertical-capability-slice-feature-structure.md), [ADR 0003: Route-Level Lazy Loading, Intent Prefetching & Bundle Splitting Strategy](./0003-route-level-lazy-loading-and-code-splitting.md)

---

## Context and Problem Statement

This monorepo enforces strict architectural and fintech invariants across `@repo/money`, `@repo/platform`, `@repo/sdk`, `@repo/ui`, `apps/web`, and `apps/admin-app`:

- One-way package DAG and vertical capability-slice isolation enforced by `@repo/config` ESLint rules (ADR 0001, ADR 0002).
- Route-level lazy loading, intent prefetching, and stale-chunk recovery (ADR 0003).
- Integer minor-unit financial math, idempotency-keyed mutations, allowlist-redacting telemetry, and MSW-backed route tests.

Ad-hoc, single-model AI prompting creates four recurring problems on a codebase with these constraints:

1. **Drift from local conventions:** Agents repeatedly rediscover naming rules, ESLint boundaries, and reference patterns instead of loading versioned, repository-specific instructions.
2. **Self-review blind spots:** When the same model plans, implements, and reviews its own work in one context, architectural or fintech flaws (such as mixed-currency math, missing idempotency keys, or cross-slice coupling) slip through.
3. **Inefficient quota usage:** Running a frontier reasoning model for routine file scaffolding wastes quota, whereas running a lightweight model for architectural planning or critical-path security review lowers defect detection.
4. **Disconnected local and CI review:** Pre-PR local reviews and automated GitHub Actions PR reviews drift unless they share the same critical-path focus and severity taxonomy.

We needed a repeatable, version-controlled AI workflow that encodes repository standards into workspace skills and assigns each delivery stage to the model best suited for it.

---

## Decision Outcome

We standardize on **versioned workspace skills under `.agents/skills/`** paired with a **4-stage multi-model feature development pipeline (`Neon → Carbon → Helium → Carbon`)** and aligned **local + CI Carbon code review**.

### 1. Workspace Skills Topology

Repository conventions and procedures are checked into `.agents/skills/` so Antigravity discovers them automatically via progressive disclosure:

```text
.agents/skills/
├── coding-standards/SKILL.md       # Enforceable TS, ESLint, Prettier, naming, fintech & Vitest standards
├── feature-coding-guide/SKILL.md   # Vertical capability-slice (ADR 0002) & lazy route (ADR 0003) blueprint
├── feature-dev-flow/SKILL.md       # 4-stage multi-model orchestration (Neon -> Carbon -> Helium -> Carbon)
└── carbon-review/SKILL.md          # Local read-only pre-PR review for critical paths
```

### 2. 4-Stage Multi-Model Pipeline (`Neon → Carbon → Helium → Carbon`)

```text
[1. Plan: Neon] ──▶ [2. Review Plan: Carbon] ──▶ [3. Execute: Helium] ──▶ [4. Review Code: Carbon]
       ▲                       │                          ▲                          │
       └── revise (max 2x) ────┘                          └──── fix (max 2x) ────────┘
```

| Stage | Subagent Type | Model | Responsibility & Gate |
| :--- | :--- | :--- | :--- |
| **Coordinator (main chat)** | Parent agent | `Gemini Neon (Medium)` *(recommended)* or `Gemini Helium (Medium)` | Orchestrates stage handoffs, manages revision/fix loops, and reports final results |
| **1. Plan Feature** | `research` (read-only) | `Gemini Neon (High)` | Reads `coding-standards` & `feature-coding-guide`; outputs a file-by-file plan (slices, domain invariants, DTOs, idempotency keys, lazy routes, MSW tests) saved to an artifact |
| **2. Review Plan** | `research` (read-only) | `Gemini Carbon (High)` | Audits Neon's plan against ADRs 0001–0003, ESLint boundaries, and fintech safety; loops back to Neon (max 2x) until `Approved` |
| **3. Execute Plan** | `self` (read/write) | `Gemini Helium (High)` | Implements the approved plan, writes unit + MSW route tests, and passes `pnpm typecheck`, `pnpm lint`, `pnpm test` (plus `pnpm build` when routes/packages change) |
| **4. Review Code** | `research` (read-only) | `Gemini Carbon (High)` | Runs `carbon-review` against the actual `git diff`; loops back to Helium (max 2x) on any `Blocker`/`High` finding until `Ready for PR` |

### 3. Coordinator Model Selection Guidelines

Because every heavy stage spawns its own pinned subagent model, the main chat coordinator does not need a `High` reasoning tier:

- **Best balance (recommended):** `Gemini Neon (Medium)` — reliable orchestration and handoff synthesis without spending `High` quota on coordination turns.
- **Most quota-efficient:** `Gemini Helium (Medium)` — lowest-cost coordinator while keeping Neon and Carbon at `High` inside their dedicated stages.
- **Small / single-slice tasks:** `Orchestrator (Neon)` may be used directly without invoking the full 4-stage flow, followed by a standalone `carbon-review` before opening a PR.

### 4. Local Pre-PR & CI Code Review Alignment

Local pre-PR reviews (`.agents/skills/carbon-review/SKILL.md`) and automated GitHub Actions PR reviews (`.github/workflows/carbon-review.yml`) share the same critical-path scope (`packages/money/**`, `packages/sdk/**`, `apps/**/transactions/**`, `apps/**/payments/**`, `apps/**/auth/**`, `apps/**/providers/**`, `packages/platform/src/env/**`, `packages/platform/src/telemetry/**`) and `Blocker` / `High` / `Medium` / `Low` severity format.

---

### Alternatives Briefly Considered

- **Single-model end-to-end prompting:** Rejected because it combines authoring and reviewing in the same context window, lacks independent architectural gates before code is written, and either under-powers critical reviews or over-spends quota on routine edits.
- **Relying solely on ESLint and CI review:** Rejected because static linters catch structural violations only *after* implementation, and CI-only review introduces slow PR round-trips instead of catching fintech/design flaws at plan time.

---

## Consequences

### Positive
- **Shift-left defect prevention:** Boundary violations, missing idempotency keys, and money-precision flaws are caught by Carbon during Stage 2 before Helium writes a single file.
- **Strict read-only review guarantees:** Running Stages 1, 2, and 4 on read-only `research` subagents prevents accidental edits during planning or code review.
- **Versioned, team-shared standards:** Updating an ADR or ESLint rule alongside `.agents/skills/coding-standards/` and `feature-coding-guide/` immediately updates agent behavior for the entire team.
- **Quota efficiency:** Fast execution runs on Helium while high-stakes planning and audits run on Neon and Carbon.

### Trade-offs / Constraints
- **Higher turn latency for trivial edits:** The full 4-stage pipeline is intended for new features and multi-file vertical slices; small bug fixes or one-line edits should skip `feature-dev-flow` and use direct edits + `carbon-review` when touching critical paths.
- **Skill maintenance:** When new ADRs, packages, or recurring capability slices are added, `.agents/skills/coding-standards/SKILL.md` and `.agents/skills/feature-coding-guide/SKILL.md` must be kept in sync.
