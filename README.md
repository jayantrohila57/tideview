# Tideview

**See what you're running.**

Tideview is an open-source, **visualization-first** container management platform with a **plugin-driven architecture**. Docker, Podman, containerd, and future runtimes ship as independent plugins; clarity and visibility are the product focus.

## Status

Early development. Applications show welcome surfaces only — no container integrations yet.

## Monorepo layout

Capability-driven workspaces (see **[ARCHITECTURE.md](./ARCHITECTURE.md)**):

```
apps/       # tideview (TUI), @tideview/web — presentation and composition
modules/    # @tideview/module-* — product capabilities (planned slots)
packages/   # @tideview/* — technical foundations (@tideview/typescript-config today)
plugins/    # @tideview/plugin-* — platform integrations (planned)
```

| Tooling                                       | Purpose               |
| --------------------------------------------- | --------------------- |
| [Turborepo](https://turbo.build/)             | Task orchestration    |
| [pnpm](https://pnpm.io/)                      | Workspaces            |
| [TypeScript](https://www.typescriptlang.org/) | Strict shared config  |
| [Biome](https://biomejs.dev/)                 | Lint, format, imports |

## Development

```bash
pnpm install
pnpm dev
pnpm build
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm verify:architecture
```

```bash
pnpm --filter tideview dev
pnpm --filter @tideview/web dev
```

## npm package

The public CLI is **`tideview`** from `apps/tui` (see [README npm release](./README.md#npm-release) section below — unchanged).

## Runtime (OpenTUI CLI)

- **Bun** >= 1.3.14 (recommended), or
- **Node.js** >= 26.4.0 with `--experimental-ffi`

## npm release

Publishing is manual. From the repo root:

```bash
pnpm install
pnpm verify:architecture
pnpm build
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test

cd apps/tui
npm pack --dry-run
npm publish --access public   # when approved
```

## License

MIT — see [LICENSE](./LICENSE).
