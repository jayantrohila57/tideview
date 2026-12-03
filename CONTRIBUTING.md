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

## Pull requests

1. Branch from `main`.
2. Keep changes focused.
3. Run `pnpm validate`.
4. Describe motivation and testing in the PR body.

## Publishing `tideview` on npm

Manual only — see [README.md](./README.md#npm-release). Do not change publish settings without explicit approval.
