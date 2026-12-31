# ADR 0005: CI/CD Pipeline, Two-Environment Topology (`dev` / `main`) & Railway Static SPA Deployment

- **Status:** Accepted
- **Date:** 2026-12-31
- **Applies to:** `.github/workflows/ci.yml`, `.githooks/pre-push`, `.dockerignore`, `apps/web/{railway.json,Dockerfile,Caddyfile}`, `apps/admin-app/{railway.json,Dockerfile,Caddyfile}`
- **Related:** [ADR 0001](./0001-monorepo-architecture.md), [ADR 0003](./0003-route-level-lazy-loading-and-code-splitting.md), [ADR 0004](./0004-multi-model-ai-feature-development-workflow.md)

---

## Context

`@repo/web` and `@repo/admin-app` share `@repo/*` packages in one `pnpm` + Turborepo monorepo (ADR 0001) but deploy as **two independent Railway services**. We need to:

1. Block unverified merges into `dev` and `main` with automated `lint`, `typecheck`, `test`, and `build` checks.
2. Avoid rebuilding both apps when only one app changes.
3. Replace fragile cloud `vite dev`/`vite preview` hosting (`502` port/host failures, ~70–100 MB Node RAM, accidental MSW exposure) with a hardened static runtime.
4. Keep environment topology right-sized for a demo/early-stage project without paying for a third persistent `staging` stack yet.

---

## Decision Outcome

Adopt a **two-environment promotion flow (`dev` → `main`)** gated by **GitHub Actions CI + Railway "Wait for CI"**, using **per-app `railway.json` watch paths** and **multi-stage Node 22 → Caddy 2 Dockerfiles**.

### 1. Environment Topology (`local` → `dev` → `production`)

```text
[Local: pnpm dev] ──PR──▶ [dev branch] ──PR──▶ [main branch]
                            │                     │
                     Railway `dev`         Railway `production`
                   (web + admin-app)       (web + admin-app)
```

| Environment    | Branch               | Runtime & API                                                                 | Purpose                                |
| :------------- | :------------------- | :---------------------------------------------------------------------------- | :------------------------------------- |
| **Local**      | `feature/*`, `fix/*` | Local Vite dev server (`pnpm dev`), optional MSW mocks                        | Day-to-day development                 |
| **Dev**        | `dev`                | Railway `dev` (Docker + Caddy) against real `dev` API (`VITE_ENABLE_MOCKS=false`) | Pre-production integration & verification |
| **Production** | `main`               | Railway `production` (Docker + Caddy) against `prod` API (`VITE_ENABLE_MOCKS=false`) | Live customer & back-office traffic    |

A dedicated `staging` tier is deferred until external UAT/QA or regulated payment sandbox rehearsals require a frozen release-candidate environment.

### 2. GitHub Actions CI Gate (`.github/workflows/ci.yml`)

- Runs `pnpm turbo run lint typecheck test build` on Node 22 (`pnpm install --frozen-lockfile` + store cache) for both `pull_request` and `push` on `dev` and `main`.
- Running CI on `dev → main` PRs verifies the exact merge commit, guards `hotfix/* → main`, and satisfies Railway's **Wait for CI** gate.
- Concurrency group `${{ github.workflow }}-${{ github.event.pull_request.number || github.sha }}` cancels stale PR runs without cancelling merge-commit runs on `dev`/`main`.

### 3. Selective Railway Watch Paths (`railway.json`)

Each service uses Root Directory `/` (so workspace `catalog:` and `packages/*` resolve) and points Config File Path to `/apps/web/railway.json` or `/apps/admin-app/railway.json`:

| Changed Path                                                                                | Rebuilds `@repo/web` | Rebuilds `@repo/admin-app` |
| :------------------------------------------------------------------------------------------ | :------------------: | :------------------------: |
| `/apps/web/**`                                                                              |         Yes          |             No             |
| `/apps/admin-app/**`                                                                        |          No          |            Yes             |
| `/packages/**`, root manifests (`package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `turbo.json`, `.dockerignore`) |         Yes          |            Yes             |
| `/docs/**`, `/.agents/**`, `README.md`                                                      |          No          |             No             |

### 4. Multi-Stage Docker Build & Caddy Runtime

Both apps use `node:22-alpine` → `caddy:2-alpine`:

- **Build stage:** Copies workspace `package.json` manifests + `pnpm-lock.yaml` first for Docker layer caching, injects Railway `VITE_*` build `ARG`s (`VITE_API_BASE_URL`, `VITE_ENABLE_MOCKS=false`, locale/timezone), and builds with `pnpm turbo run build --filter=@repo/<app>`.
- **Runtime stage:** Copies only `apps/<app>/dist` to `/srv` (~10–15 MB RAM), deletes `/srv/mockServiceWorker.js` unless `VITE_ENABLE_MOCKS=true` is explicitly passed at build time (allowing standalone demo deploys before a backend API exists while keeping default production builds mock-free), listens on `:{$PORT:8080}` (`auto_https off`, `admin off` behind Railway TLS), and configures `try_files {path} /index.html`, `/healthz` (`200 ok`), `zstd`/`gzip`, immutable caching on `/assets/*` (ADR 0003), and baseline security headers (`nosniff`, `DENY`, `Referrer-Policy`, `-Server`).

---

## Alternatives Considered & Production Evolution Path

- **Static Edge CDN (Cloudflare Pages / AWS S3 + CloudFront) — *Recommended Production Upgrade*:** For a pure static SPA at scale, global edge hosting is superior to single-region containers (lower latency, unlimited/cheap bandwidth, instant atomic rollbacks, WAF, and **Cloudflare Access / Zero Trust** to lock down `admin-app` before JS is even served). Deferred here so the demo/early-stage monorepo stays on one platform (Railway) alongside backend services; migrating the static `dist/` output later is trivial.
- **Next.js (e.g., on Vercel):** Not adopted because neither `web` nor `admin-app` requires SSR/SEO or a frontend BFF layer; Vite SPA keeps builds faster, avoids server-runtime cost/complexity, and remains hosting-agnostic.
- **Running `vite dev` / `vite preview` in containers:** Rejected due to higher RAM, `allowedHosts`/healthcheck issues, and dev-mode exposure.
- **Deploying via `railway up` in GitHub Actions:** Rejected in favor of native GitHub integration + **Wait for CI** (no long-lived deploy tokens in GitHub Secrets).

---

## Consequences

- **Positive:** Lightweight (~10–15 MB) deterministic static runtime, zero-downtime `/healthz` rollouts, isolated per-app deploys, and version-controlled infra config.
- **Trade-offs:**
  - Changing build-time `VITE_*` variables in Railway requires a **redeploy/rebuild**, not just a restart.
  - Adding a new workspace package under `packages/*` or `apps/*` requires adding its `package.json` `COPY` line to both Dockerfiles.
