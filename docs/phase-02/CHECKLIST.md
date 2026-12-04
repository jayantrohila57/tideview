# Phase 02 — CLI, Web, TUI, and shared core

Progress uses **IST** (`Asia/Kolkata`).

| Updated (IST)    | Completion | Status       |
| ---------------- | ---------- | ------------ |
| 2026-12-04 10:45 | 100%       | Ready for PR |

## Completed

- [x] Branch `feat/phase-02-cli-web-core` (stacked on Phase 01)
- [x] `TideviewCore` in contracts; `createTideviewCore()` in module-platform-discovery; CLI bootstrap
- [x] `@tideview/tui`, `@tideview/server`; npm root `apps/cli` (`tideview`)
- [x] CLI: default/tui/web, `--port`, `--no-open`, `--version`, `--help`
- [x] Web: Vite + COSS UI (shadcn registry `@coss/*`), neutral tokens, light/dark/system, collapsible sidebar, platform switcher, breadcrumbs, tooltips, connection badges
- [x] Fastify loopback API + session token; `/api/session` public on loopback only
- [x] Mandatory tarball **web smoke** (assets, SPA, session, platforms auth, Host/Origin, port conflict, shutdown)
- [x] Docs: `apps/cli` publish path, boundary audit (`BOUNDARIES.md`)
- [x] Changeset `.changeset/phase-02-cli-web-core.md` (minor)

## Validation evidence (2026-12-04, local)

```bash
pnpm validate          # pass (architecture, biome, typecheck, build, test, changesets, versions)
pnpm release:dry-run   # pass — TUI PTY smoke + mandatory web smoke (ignore-scripts + normal install)
```

Tarball checks include: `tideview web --no-open`, `GET /api/health`, `GET /api/session`, authenticated `GET /api/platforms`, SPA `index.html` fallback, 403 on bad Host/Origin (raw HTTP), port-in-use rejection, SIGTERM shutdown.

## PR #5 (Phase 01)

- **State:** open → `dev`
- **quality (ubuntu, node 22):** success
- **Release verification:** failed on Phase 01 pack (`workspace:*`); addressed in Phase 02 esbuild bundle + `prepare-publish.mjs`
- **CI required:** failed (release job); expected until Phase 01/02 publish path lands

## Not verified / deferred

- **Browser E2E** in CI (Playwright) — covered by release web smoke only
- **COSS `tw-animate-css`** — not added; motion kept minimal per product direction
- **Retarget PR base to `dev`** — do after PR #5 merges (explicit user step)

## Blockers

- None for Phase 02 completion. Merge/publish require explicit approval.
