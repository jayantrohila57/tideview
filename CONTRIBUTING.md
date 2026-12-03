# Contributing to Tideview

Read **[ARCHITECTURE.md](./ARCHITECTURE.md)** before adding code. Tideview separates **apps**, **modules**, **packages**, and **plugins** with enforced dependency direction.

## Prerequisites

- Node.js **>= 20.11.0** (Active LTS — 20.x and 22.x supported in CI)
- pnpm **10+** (`corepack enable pnpm`)

## Repository layout

```
apps/       # User experiences (tideview CLI, @tideview/web)
modules/    # Product capabilities (@tideview/module-*)
packages/   # Technical foundations (@tideview/brand, architecture-validator, typescript-config, …)
plugins/    # Platform adapters (@tideview/plugin-docker, …)
```

## Development

```bash
pnpm install
pnpm validate
```

`pnpm validate` runs architecture verification, `pnpm check` (Biome format/lint/import assist), typecheck, Turborepo build, and tests. See [docs/standards/CODE-QUALITY.md](./docs/standards/CODE-QUALITY.md).

## Boundaries

- Run `pnpm validate` (or at minimum `pnpm verify:architecture`) before opening a PR.
- Do not add cross-workspace relative imports into another package's `src/`.
- Do not place business logic or engine integrations in `apps/`.
- Keep browser bundles free of privileged Node / socket code.
- Client components in the web app (`"use client"`) must not import Node builtins.

Architecture rules are enforced by **`@tideview/architecture-validator`** (TypeScript AST analysis).

## Commits and versioning

1. Run **`pnpm validate`** (full gate).
2. Add a **Changeset** (`pnpm changeset`) or stage an updated [`.release-impact/no-release.json`](./.release-impact/no-release.json) with `stagedFingerprint` and `stagedPaths` matching the staged impact files (`pnpm run release:cli print-no-release-hint` while changes are staged).
3. Use **Conventional Commits** (enforced by Lefthook + commitlint).
4. Run **`pnpm validate`** again before committing.

See [docs/standards/GIT-WORKFLOW.md](./docs/standards/GIT-WORKFLOW.md) and [docs/standards/VERSIONING.md](./docs/standards/VERSIONING.md).

## Pull requests

1. Branch from `dev` or `main` per [GIT-WORKFLOW.md](./docs/standards/GIT-WORKFLOW.md).
2. Conventional **PR title** required.
3. CI must pass (`pnpm validate`).

## Publishing `tideview` on npm

Manual, protected workflows only — see [docs/standards/RELEASING.md](./docs/standards/RELEASING.md). **No publish during setup.** First target: `tideview@0.0.1`.
