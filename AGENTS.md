# Agent guide — Tideview monorepo

Tideview is **visualization-first** and **plugin-driven**. Do not add container runtime logic, topology graphs, or management APIs unless explicitly requested.

## Workspace layers

| Layer    | Path         | May depend on              |
| -------- | ------------ | -------------------------- |
| Apps     | `apps/*`     | modules, packages, plugins |
| Modules  | `modules/*`  | packages only              |
| Packages | `packages/*` | packages only              |
| Plugins  | `plugins/*`  | packages only              |

**Apps compose; they do not own domain rules.**

## Applications

- **`tideview`** (`apps/tui`) — public npm CLI. **Ink 6 + React 19** on **Node.js >= 20.11** (Active LTS). Terminal styling follows the **termcn** / Ink component pattern (no Portcn dependency; no OpenTUI/Bun/FFI).
- **`@tideview/web`** (`apps/web`) — private **Next.js 15 App Router**, shadcn/ui, Tailwind v4, Lucide.

Shared copy: `@tideview/brand`.

## Validation (required before proposing merges)

```bash
pnpm validate
```

Includes architecture verification (`@tideview/architecture-validator`), `pnpm check` (Biome CI — strict preset `all`), typecheck, build, and tests. See `docs/standards/CODE-QUALITY.md`.

## Boundaries enforced by tooling

- Workspace `package.json` dependency direction and cycles
- TypeScript AST: static/dynamic/re-export imports, deep `@tideview/*/src` paths, cross-workspace relative imports
- Client components (`"use client"`) in web must not import Node builtins

## Do not

- Import across workspace source trees (use package exports + `workspace:*`).
- Add engine integrations or privileged sockets to the web bundle.
- Create empty `package.json` placeholders under `modules/` or `plugins/`.
- Publish or change `apps/tui` npm settings without explicit approval.
- Depend on **Portcn** or any external product codebase.
