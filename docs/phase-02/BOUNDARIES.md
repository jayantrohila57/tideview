# Phase 02 — application boundary audit

## Composition (only `apps/cli`)

| Consumer           | Depends on                                          | Must not import               |
| ------------------ | --------------------------------------------------- | ----------------------------- |
| `tideview` CLI     | `packages/tui`, `packages/server`, modules, plugins | `@tideview/web`               |
| `@tideview/web`    | `packages/contracts`, `packages/brand`              | TUI, server, modules, plugins |
| `@tideview/tui`    | `packages/contracts`, `packages/brand`              | web, server, modules, plugins |
| `@tideview/server` | `packages/contracts`, `packages/brand`              | web, tui, modules, plugins    |

Plugin wiring and `createTideviewCore()` live in **`apps/cli`** and **`@tideview/module-platform-discovery`** only. Discovery logic is not duplicated in Web or TUI renderers.

## Package placement

- **`packages/tui`** and **`packages/server`** are presentation/runtime libraries under `packages/*` (depend on `packages` only). This matches “apps compose; packages provide foundations.” They are **not** published independently; the public npm artifact bundles CLI + embedded web assets.
- **`apps/tui`** / **`apps/server`** remain thin dev entrypoints for `pnpm dev:tui` / `pnpm dev:server`.

## Verified by tooling

- `pnpm verify:architecture` — dependency direction and cycles
- `pnpm validate` — full monorepo gate
