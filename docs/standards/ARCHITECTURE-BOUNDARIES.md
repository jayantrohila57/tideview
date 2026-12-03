# Architecture boundaries

Enforced by **`@tideview/architecture-validator`** (AST import analysis + `package.json` graph).

## Allowed

- `apps` → `modules`, `packages`, `plugins`
- `modules` → `packages`
- `plugins` → `packages`
- `packages` → `packages`

## Prohibited

- `packages` → `modules`, `plugins`, `apps`
- `plugins` → `modules`, `apps`, other concrete `plugins`
- `modules` → `apps`, concrete `plugins`
- `apps` → other `apps`
- Cycles, deep `@tideview/*/src` imports, cross-tree relative imports
- **Path aliases** that resolve outside the app workspace (`@/`, `#`, …) — resolved via package `tsconfig.json`

## Client boundary

`"use client"` modules in `@tideview/web` must not import Node builtins.

## Verification

```bash
pnpm verify:architecture
```

See [ARCHITECTURE.md](../../ARCHITECTURE.md) for product structure.
