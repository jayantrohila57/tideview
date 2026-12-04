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
packages/   # @tideview/* — technical foundations (brand, architecture-validator, typescript-config, …)
plugins/    # @tideview/plugin-* — platform integrations (planned)
```

| Tooling                                       | Purpose               |
| --------------------------------------------- | --------------------- |
| [Turborepo](https://turbo.build/)             | Task orchestration    |
| [pnpm](https://pnpm.io/)                      | Workspaces            |
| [TypeScript](https://www.typescriptlang.org/) | Strict shared config  |
| [Biome](https://biomejs.dev/)                 | Lint, format, imports |

## Applications

| Package         | Path       | Stack                                               |
| --------------- | ---------- | --------------------------------------------------- |
| `tideview`      | `apps/cli` | **Ink 6** TUI + local **Vite** web — public npm CLI |
| `@tideview/web` | `apps/web` | **Next.js 15** App Router, Tailwind v4, shadcn/ui   |

Shared copy and versioning constants: **`@tideview/brand`**.

## Development

**Runtime:** Node.js **>= 20.11** (Active LTS). No Bun or native FFI.

```bash
pnpm install
pnpm dev
pnpm validate    # full quality + release policy gates
```

Individual tasks:

```bash
pnpm build
pnpm typecheck
pnpm check
pnpm lint
pnpm format:check
pnpm test
pnpm changeset
pnpm verify:architecture
pnpm release:dry-run
```

Versioning: [docs/standards/VERSIONING.md](docs/standards/VERSIONING.md). Releasing: [docs/standards/RELEASING.md](docs/standards/RELEASING.md).

```bash
pnpm --filter tideview dev
pnpm --filter @tideview/web dev
```

## npm package

The public CLI is **`tideview@0.0.1`** from `apps/cli`. Production builds bundle application code, embed compiled web assets, and ship runtime dependencies required for the local Fastify server and Ink TUI (`fastify`, `@fastify/static`, `ink`, `react`).

## npm release

**Published:** [tideview@0.0.1](https://www.npmjs.com/package/tideview) (`latest`). See `docs/standards/RELEASING.md` for stable/canary workflows and OIDC setup.

```bash
pnpm release:check
pnpm release:dry-run
```

## License

MIT — see [LICENSE](./LICENSE).
