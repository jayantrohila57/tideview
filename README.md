# Tideview

**See what you're running.**

Tideview is an open-source, **visualization-first** container management platform with a **plugin-driven architecture**. Platform runtimes (Docker, Podman, containerd, and others) integrate as plugins; clarity and visibility are the product focus.

## Status

**v0.1.0 architecture foundation** (in progress on `feat/phase-02-cli-web-core`). The active tree ships unified CLI distribution, generic contracts, plugin SDK/registry lifecycle, runtime module composition, loopback API scaffolding, and minimal Ink / Vite welcome surfaces. **No engine probing, Docker/Podman plugins, or platform discovery UI** in this release line — prior discovery work remains in Git history.

## Monorepo layout

Capability-driven workspaces (see **[ARCHITECTURE.md](./ARCHITECTURE.md)**):

```
apps/       # tideview (CLI), @tideview/web — thin composition
modules/    # @tideview/module-* — product capabilities (runtime composition today)
packages/   # @tideview/* — contracts, SDK, transport, server, TUI, tooling
plugins/    # README placeholders until platform plugins return
```

| Tooling                                       | Purpose               |
| --------------------------------------------- | --------------------- |
| [Turborepo](https://turbo.build/)             | Task orchestration    |
| [pnpm](https://pnpm.io/)                      | Workspaces            |
| [TypeScript](https://www.typescriptlang.org/) | Strict shared config  |
| [Biome](https://biomejs.dev/)                 | Lint, format, imports |

## Applications

| Package         | Path       | Stack                                                       |
| --------------- | ---------- | ----------------------------------------------------------- |
| `tideview`      | `apps/cli` | **Ink 6** TUI + local **Vite** web — public npm CLI         |
| `@tideview/web` | `apps/web` | **Vite 7**, React 19, Tailwind v4, TanStack Router, COSS UI |

Shared copy and versioning constants: **`@tideview/brand`**.

## Development

**Runtime:** Node.js **>= 20.11** (Active LTS). No Bun or native FFI.

```bash
pnpm install
pnpm dev          # Vite + loopback API dev entrypoints
pnpm dev:tui      # Ink welcome screen
pnpm validate     # full quality + release policy gates
```

```bash
pnpm build
pnpm release:dry-run
pnpm release:canary:dry-run
```

Versioning: [docs/standards/VERSIONING.md](docs/standards/VERSIONING.md). Releasing: [docs/standards/RELEASING.md](docs/standards/RELEASING.md).

## npm package

The public CLI is **`tideview`** from `apps/cli` (package version tracks Changesets; target **0.1.0** for this foundation). Production builds embed compiled web assets and ship runtime dependencies for Fastify and Ink.

## License

MIT — see [LICENSE](./LICENSE).


## Project completion

**MVP: 40% (2/5)** · **Overall: 25% (2/8)** — milestone-based estimate, 2026-12-28.

The active release line has architectural contracts/plugin lifecycle and CLI/TUI/web scaffolding. MVP still needs runtime discovery, actual runtime plugins, and usable runtime inspection UI. Broader milestones also include cross-runtime integration, lifecycle/operational workflows, and end-to-end release verification. See [Status](#status); prior discovery code in Git history is not counted as shipped.

Milestones are equally weighted; this is an evidence-based scope snapshot, not a time estimate or certification of untested functionality.
