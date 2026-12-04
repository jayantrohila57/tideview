# Phase 01 — Platform discovery and plugin architecture

Progress tracking uses **IST** (`Asia/Kolkata`).

| Updated (IST)    | Implementation | Verified acceptance |
| ---------------- | -------------- | ------------------- |
| 2026-12-04 11:15 | **Complete**   | **Pending**         |

**Implementation complete** means code, tests, and Changeset are on the consolidated branch. **Verified acceptance** means local manual TUI/Web checks, full CI green on PR targeting `dev`, and explicit maintainer approval — not merge or release.

## Implementation (complete)

- [x] Shared contracts (`@tideview/contracts`)
- [x] Plugin SDK v1.0.0 (`@tideview/plugin-sdk`)
- [x] Plugin registry (`@tideview/plugin-registry`)
- [x] Unix HTTP transport (`@tideview/transport`)
- [x] Docker plugin (`@tideview/plugin-docker`) — `/version`, `/_ping`
- [x] Podman plugin (`@tideview/plugin-podman`) — `/libpod/version`, `/libpod/_ping`
- [x] Platform discovery module (`@tideview/module-platform-discovery`)
- [x] Platform discovery UI (Ink) — `packages/tui` (composed by `tideview` CLI; thin `apps/tui` dev entry)
- [x] Unit tests (fixtures; transport unix socket integration test)
- [x] Changeset `.changeset/phase-01-platform-discovery.md` (`tideview` minor)
- [x] `pnpm validate` and `pnpm release:dry-run` on consolidated tree (Phase 02 publish path)

## Verified acceptance (pending)

- [x] Consolidated PR [#6](https://github.com/jayantrohila57/tideview/pull/6) targeting `dev` — **CI required** and **Release verification** pass (2026-12-04)
- [ ] Manual: TUI platform discovery with Docker and/or Podman on host
- [ ] Manual: Web dashboard shows same discovery data (see Phase 02 checklist for commands)
- [ ] Maintainer sign-off before merge to `dev`, publish, or Phase 03

## Blockers

_None for implementation._
