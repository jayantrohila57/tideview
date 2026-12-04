# Phase 02 — Architecture foundation (Tideview v0.1.0)

Progress uses **IST** (`Asia/Kolkata`).

| Updated (IST)    | Implementation | Verified acceptance |
| ---------------- | -------------- | ------------------- |
| 2026-12-04 16:40 | **Complete**   | **Accepted**        |

**Implementation complete** means the architecture-only tree, docs, changeset, and automated gates below. **Verified acceptance** is maintainer review before commit, merge, version bump to **0.1.0**, or publish.

## Implementation (complete)

- [x] `TideviewCore` — `pluginCount`, `initialize()`, `dispose()` (`@tideview/contracts`, `@tideview/module-runtime`)
- [x] CLI bootstrap: empty `PluginRegistry` composition root (`apps/cli`)
- [x] `@tideview/plugin-sdk` — `initialize`, `healthCheck`, `resolveCapabilities`, `dispose` (no engine probing)
- [x] `@tideview/plugin-registry` — register, initialize-once, dispose, fixture-backed tests
- [x] `@tideview/transport` — unix HTTP helper + isolated socket fixture test
- [x] Ink TUI welcome only (`packages/tui`); Web welcome + COSS shell (`apps/web`)
- [x] Fastify loopback API: `/api/health`, `/api/version`, `/api/session`, `/api/app/status` (auth + Host/Origin guards)
- [x] Unified npm `tideview` bundle; release web + TUI smokes updated for `/api/app/status`
- [x] Removed from active tree: Docker/Podman plugins, discovery module, discovery contracts/endpoints/screens
- [x] Changeset `.changeset/architecture-foundation-v0.1.0.md` (`tideview` minor → **0.1.0** when released)

## Validation evidence

```bash
pnpm validate
pnpm release:dry-run
pnpm release:canary:dry-run
```

## Local manual test

```bash
pnpm dev:tui
pnpm dev:server   # terminal A
pnpm dev:web      # terminal B — or pnpm dev
```

Expect welcome copy only; **no** automatic engine probing or mock platform data.

## Verified acceptance

Accepted **2026-12-04 13:45 IST** (maintainer sign-off for architecture-only foundation).

- [x] Maintainer review of refactor diff
- [x] Manual TUI welcome (`pnpm dev:tui`)
- [x] Manual Web welcome (dev — `pnpm dev` / http://localhost:5173)
- [x] Sign-off for merge to `dev` and eventual **0.1.0** release (stable publish not executed yet)

## macOS consumer testing (published canary)

Accepted **2026-12-04** (maintainer) — npm install `tideview@canary` (`0.0.0-canary-20261204103548`) on macOS:

- [x] `npx tideview@canary --version` — expected prerelease version
- [x] `npx tideview@canary tui` — Ink welcome TUI
- [x] `npx tideview@canary web` — loopback dashboard (default port **4177**)
- [x] Sign-off to promote `dev` → `main` and publish stable **0.1.0**

## Not in scope

- Platform plugins or discovery UI in this release
- Container management features
- Browser E2E in CI (tarball web smoke only)
