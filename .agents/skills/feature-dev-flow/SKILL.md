---
name: feature-dev-flow
description: >-
  End-to-end 4-stage multi-model feature development workflow for this monorepo:
  (1) Plan feature with Gemini Neon, (2) Review plan with Gemini Carbon,
  (3) Execute approved plan with Gemini Helium, and (4) Review code with Gemini
  Carbon. Use when the user asks to build or develop a feature using the
  standard multi-model flow, or asks for the Neon -> Carbon -> Helium -> Carbon
  pipeline.
---

# Feature Development Flow (Neon → Carbon → Helium → Carbon)

Orchestrate feature delivery across four explicit stages with strict separation
between planning, architectural review, implementation, and code review.

```text
[1. Plan: Neon] ──▶ [2. Review Plan: Carbon] ──▶ [3. Execute: Helium] ──▶ [4. Review Code: Carbon]
       ▲                       │                          ▲                          │
       └── revise (max 2x) ────┘                          └──── fix (max 2x) ────────┘
```

## Required Reference Skills

Every stage must adhere to these workspace skills:

- [coding-standards](../coding-standards/SKILL.md) — TypeScript, ESLint,
  Prettier, naming, dependency boundaries, fintech safety, and testing rules.
- [feature-coding-guide](../feature-coding-guide/SKILL.md) — Vertical
  capability-slice layout (ADR 0002) and route-level lazy loading (ADR 0003).
- [carbon-review](../carbon-review/SKILL.md) — Critical-path pre-PR code review
  checklist and output format.

---

## Stage 1 — Plan Feature (`Gemini Neon`)

**Goal:** Produce a complete, file-by-file technical plan grounded in the
current codebase without editing any files.

1. Invoke the `research` subagent:
   - `TypeName: "research"`
   - `Model: "Gemini Neon (High)"` (use `"Gemini Neon (Medium)"` only if the
     user explicitly requests a lighter/faster pass)
   - `Role: "Feature Architect (Neon)"`
2. Instruct Neon to:
   - Read `.agents/skills/coding-standards/SKILL.md`,
     `.agents/skills/feature-coding-guide/SKILL.md`, and relevant files in the
     target app/package (e.g., `apps/admin-app/src/features/transactions/` as
     reference).
   - Inspect existing routes, providers, MSW setup, and package exports before
     proposing any new symbols.
   - Return a structured **Feature Plan** containing:
     1. **Scope & App/Package Placement**: Target app (`apps/web` or
        `apps/admin-app`) and whether any entity-agnostic package changes are
        needed.
     2. **File-by-File Blueprint**: Exact paths under
        `src/features/<features>/` (`model/`, `api/`, capability slices,
        `testing/`, `<features>-view.tsx`, `index.ts`) and route wiring
        (`src/routes/*`, `src/layouts/root-layout.tsx`, `src/mocks/browser.ts`).
     3. **Domain Model & Fintech Invariants**: Money minor units (`@repo/money`),
        status transitions, per-currency rules, and validation constraints.
     4. **API Contracts, Caching & Idempotency**: DTOs, adapters, `HttpClient`
        calls, `Idempotency-Key` lifecycle, query keys, and cache invalidation.
     5. **UI, Accessibility & Error Handling**: `@repo/ui` primitives, pure
        presentational boundaries, `ConfirmDialog` flows, empty/error/loading
        states, and `RouteErrorBoundary` compatibility.
     6. **Test & Verification Matrix**: Unit tests (`*.test.ts`), route/UI
        integration tests (`*.test.tsx` with MSW), edge cases, and commands.
     7. **Open Questions / Assumptions**: Any product ambiguity that needs user
        confirmation.
3. Save Neon's plan to a markdown artifact (e.g., `feature-plan.md` in the
   artifact directory) so later stages reference a single source of truth.

---

## Stage 2 — Review Plan (`Gemini Carbon`)

**Goal:** Catch architectural, boundary, security, and fintech flaws *before*
any code is written.

1. Invoke the `research` subagent:
   - `TypeName: "research"`
   - `Model: "Gemini Carbon (High)"`
   - `Role: "Plan Reviewer (Carbon)"`
2. Pass the full Feature Plan from Stage 1 and instruct Carbon to review it
   strictly read-only against:
   - `coding-standards` and `feature-coding-guide` (ESLint DAG boundaries,
     pure `model/`, isolated capability slices, pure `.tsx` components, pure
     kebab-case naming, `catalog:` deps, ADR 0003 lazy route wiring).
   - Fintech invariants: integer minor-unit money math, no mixed-currency
     aggregation, `Idempotency-Key` on retryable mutations, `retry: false` in
     TanStack Query, PII-safe logging, no `window.confirm`.
   - Test completeness: missing negative/zero/currency-boundary, error/retry,
     or URL-sync integration cases.
3. Require Carbon to return:
   - **Verdict**: `Approved` | `Revise Plan` | `Blocked`
   - **Findings** grouped by `Blocker`, `High`, `Medium`, `Low` with exact
     plan section, risk, and concrete correction.
4. **Plan Gate**:
   - If Carbon returns `Revise Plan` or `Blocked` (any `Blocker` or `High`
     finding), send the findings back to the **existing Neon subagent** via
     `send_message` to update the plan, then re-verify with the **existing
     Carbon subagent** via `send_message` (max **2** revision cycles; if still
     blocked, escalate to the user).
   - Once Carbon returns `Approved`, update the plan artifact. If the plan
     contains open product questions or large architectural choices, pause and
     get user confirmation before Stage 3.

---

## Stage 3 — Execute Plan (`Gemini Helium`)

**Goal:** Implement the Carbon-approved plan cleanly and verify all checks pass.

1. Invoke the `self` subagent:
   - `TypeName: "self"`
   - `Model: "Gemini Helium (High)"` (use `"Gemini Helium (Medium)"` only if
     the user explicitly requests a lighter pass)
   - `Role: "Feature Implementer (Helium)"`
2. Pass the Carbon-approved plan (and any resolved user answers) and instruct
   Helium to:
   - Read `.agents/skills/coding-standards/SKILL.md` and
     `.agents/skills/feature-coding-guide/SKILL.md`.
   - Implement the plan step by step without deviating from approved boundaries,
     naming, or contracts (if a necessary deviation is discovered, document it
     explicitly in the final report).
   - Write all planned unit tests (`*.test.ts`), MSW fixtures/handlers, and
     route integration tests (`*.test.tsx`).
   - Run the full verification gate before reporting completion:
     ```bash
     pnpm typecheck
     pnpm lint
     pnpm test
     ```
     Plus `pnpm build` whenever routes, Vite config, or package exports changed.
   - Return a summary of created/modified files, verification command results,
     and any deviations from the plan.

---

## Stage 4 — Review Code (`Gemini Carbon`)

**Goal:** Perform a high-signal, read-only diff review before opening a PR.

1. Follow [carbon-review](../carbon-review/SKILL.md):
   - Collect the exact change set (`git status --short`, `git diff --stat`, and
     the full diff of staged/unstaged/branch changes).
   - Invoke the `research` subagent:
     - `TypeName: "research"`
     - `Model: "Gemini Carbon (High)"`
     - `Role: "Carbon Code Reviewer"`
   - Pass the changed file list, diff, and both the `carbon-review` checklist
     and `coding-standards` / `feature-coding-guide` checks.
2. **Code Review Gate**:
   - Require Carbon's standard output (`Scope`, `Verdict`: `Ready for PR` |
     `Review comments to address` | `Blocker found`, and `Findings` grouped by
     `Blocker`, `High`, `Medium`, `Low` with `file:line`, impact, fix, and test).
   - If any `Blocker` or `High` finding is reported:
     1. Send the exact findings to the **existing Helium subagent** via
        `send_message` to apply fixes and re-run `pnpm typecheck`, `pnpm lint`,
        and `pnpm test`.
     2. Re-run Carbon code review on the updated diff (max **2** fix cycles;
        escalate to the user if blockers persist).
   - Once Carbon returns `Ready for PR` (or only non-blocking `Low`/`Medium`
     notes remain), present a concise final summary to the user with:
     - Plan artifact link
     - Files changed
     - Verification results (`typecheck`, `lint`, `test`, `build`)
     - Carbon's final verdict and any remaining non-blocking notes.
