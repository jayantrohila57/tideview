# Contributing to Tideview

Read **[ARCHITECTURE.md](./ARCHITECTURE.md)** before adding code. Tideview separates **apps**, **modules**, **packages**, and **plugins** with enforced dependency direction.

## Prerequisites

- Node.js **>= 26.4.0** (OpenTUI on Node requires `--experimental-ffi`)
- **Bun >= 1.3.14** (recommended for TUI development)
- pnpm **10+** (`corepack enable pnpm`)

## Repository layout

```
apps/       # User experiences (tideview CLI, @tideview/web)
modules/    # Product capabilities (@tideview/module-*)
packages/   # Technical foundations (@tideview/typescript-config, contracts, …)
plugins/    # Platform adapters (@tideview/plugin-docker, …)
```

## Development

```bash
pnpm install
pnpm verify:architecture
pnpm build
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
```

## Boundaries

- Run `pnpm verify:architecture` before opening a PR.
- Do not add cross-workspace relative imports into another package's `src/`.
- Do not place business logic or engine integrations in `apps/`.
- Keep browser bundles free of privileged Node / socket code.

## Pull requests

1. Branch from `main`.
2. Keep changes focused.
3. Run the full validation commands above.
4. Describe motivation and testing in the PR body.

## Publishing `tideview` on npm

Manual only — see [README.md](./README.md#npm-release). Do not change publish settings without explicit approval.
