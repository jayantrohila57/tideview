# Phase 02 — CLI, Web, TUI, and shared core

Progress uses **IST** (`Asia/Kolkata`).

| Updated (IST)    | Implementation | Verified acceptance |
| ---------------- | -------------- | ------------------- |
| 2026-12-04 11:15 | **Complete**   | **Pending**         |

**Implementation complete** means code, mandatory tarball smoke, docs, and Changeset are on the consolidated branch stacked with Phase 01. **Verified acceptance** means you have run the local TUI and Web commands below, CI is green on the single PR → `dev`, and you approve merge — we do not merge, publish, or start Phase 03 until then.

## Implementation (complete)

- [x] `TideviewCore` in contracts; `createTideviewCore()` in module-platform-discovery; CLI bootstrap (`apps/cli`)
- [x] `@tideview/tui`, `@tideview/server`; npm root `apps/cli` (`tideview`)
- [x] Independent interfaces: TUI (Ink) and Web (Vite) — no cross-import; CLI composes core + plugins
- [x] CLI: default / `tui` / `web`, `--port`, `--no-open`, `--version`, `--help`
- [x] Web: Vite + COSS UI (`@coss/*` via shadcn registry), neutral tokens, light/dark/system, shell (sidebar, platform switcher, breadcrumbs, connection badges)
- [x] Fastify loopback API + session Bearer; `/api/session` reachable without Bearer on loopback only
- [x] Mandatory tarball **web smoke** in release tooling (assets, SPA, session, platforms auth, Host/Origin, port conflict, shutdown)
- [x] Docs: `apps/cli` publish path, `docs/phase-02/BOUNDARIES.md`
- [x] Changeset `.changeset/phase-02-cli-web-core.md` (`tideview` minor) — **both** Phase 01 and Phase 02 changesets preserved on consolidated PR

## Validation evidence (local, consolidated branch)

```bash
pnpm validate          # architecture, biome, typecheck, build, test, changesets, versions
pnpm release:dry-run   # TUI PTY smoke + mandatory web smoke (ignore-scripts + normal install)
```

## Local manual test commands (verified acceptance)

From repository root after `pnpm install`:

```bash
# TUI — platform discovery (Docker/Podman on host)
pnpm dev:tui

# Web dashboard — terminal A: API on loopback
pnpm dev:server

# Web dashboard — terminal B: Vite dev server (proxies /api → TIDEVIEW_API_PORT, default 4177)
pnpm dev:web

# Or both web + API dev processes in one terminal:
pnpm dev
```

Production-like single package (optional, closer to npm install):

```bash
pnpm --filter tideview build
node apps/cli/dist/main.js                    # default → TUI
node apps/cli/dist/main.js web --no-open --port 4177   # API + bundled SPA
# Open http://127.0.0.1:4177 in a browser
```

## Verified acceptance (pending)

- [ ] Single PR **#6** (or successor) **base `dev`** — superseded stacked PR #5 closed only after diff review
- [ ] **CI required** + **Release verification** + **quality** pass on GitHub Actions (no `--no-verify`, no weakened checks)
- [ ] Manual TUI test (commands in README section below)
- [ ] Manual Web test (commands below)
- [ ] Maintainer sign-off

## Not in scope yet

- Browser E2E in CI (Playwright) — release web smoke only
- **COSS `tw-animate-css`** — omitted; minimal motion
- Merge to `dev`, npm publish, Phase 03 — **blocked on verified acceptance**

## Blockers

_None for implementation._
