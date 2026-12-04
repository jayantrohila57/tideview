# Tideview architecture

Tideview is a **capability-driven**, **plugin-oriented** monorepo for visualization-first container infrastructure.

> **Packages** provide technical foundations.  
> **Plugins** provide platform integrations.  
> **Modules** provide product capabilities.  
> **Apps** provide user experiences.

## Workspace categories

| Category     | Path         | Responsibility                                                                             |
| ------------ | ------------ | ------------------------------------------------------------------------------------------ |
| **Apps**     | `apps/*`     | Rendering, routing, composition, DI, platform-specific UI. No domain or engine logic.      |
| **Modules**  | `modules/*`  | Product capabilities: domain logic, services, schemas, selectors, runtime-agnostic hooks.  |
| **Packages** | `packages/*` | Shared technical utilities: contracts, SDK, transport, config, TS presets.                 |
| **Plugins**  | `plugins/*`  | Platform adapters (README placeholders in v0.1.0; implementations ship in later releases). |

### Current applications

| Package                | Path              | Stack                                                                |
| ---------------------- | ----------------- | -------------------------------------------------------------------- |
| `tideview`             | `apps/cli`        | Public npm CLI; esbuild bundle; composes TUI, server, and web assets |
| `@tideview/tui-app`    | `apps/tui`        | Thin dev entry delegating to `tideview` TUI scripts                  |
| `@tideview/web`        | `apps/web`        | Vite, React 19, Tailwind v4, TanStack Router/Query                   |
| `@tideview/server-app` | `apps/server`     | Thin dev entry for the local API during web development              |
| `@tideview/tui`        | `packages/tui`    | Ink 6 terminal UI (presentation only; accepts `TideviewCore`)        |
| `@tideview/server`     | `packages/server` | Fastify loopback API + static SPA hosting                            |

## Dependency direction

```mermaid
flowchart TB
  subgraph apps["apps/"]
    CLI["tideview (CLI)"]
    WEB["@tideview/web"]
  end

  subgraph uipackages["UI packages"]
    TUI["@tideview/tui"]
    SRV["@tideview/server"]
  end

  subgraph modules["modules/"]
    MOD["@tideview/module-*"]
  end

  subgraph packages["packages/"]
    PKG["@tideview/*"]
  end

  subgraph plugins["plugins/"]
    PLG["@tideview/plugin-*"]
  end

  CLI --> TUI
  CLI --> SRV
  CLI --> MOD
  CLI --> PLG
  WEB --> PKG
  TUI --> PKG
  SRV --> PKG
  MOD --> PKG
  PLG --> PKG
  PKG --> PKG
```

### Allowed dependencies

- `apps` → `modules`, `packages`, `plugins`
- `modules` → `packages`
- `plugins` → `packages`
- `packages` → `packages`

### Prohibited dependencies

- `packages` → `modules`, `plugins`, `apps`
- `plugins` → `modules`, `apps`, other concrete `plugins`
- `modules` → `apps`, concrete `plugins`
- `apps` → other `apps`
- Circular workspace dependencies
- Cross-workspace imports via **relative paths into another workspace's source tree**

Modules access platforms only through **contracts** and **injected plugin interfaces**, not direct plugin imports.

## Workspace naming

| Location          | npm name                  | Visibility                               |
| ----------------- | ------------------------- | ---------------------------------------- |
| `apps/cli`        | `tideview`                | **Public** (npm CLI)                     |
| `apps/tui`        | `@tideview/tui-app`       | Private                                  |
| `apps/server`     | `@tideview/server-app`    | Private                                  |
| `packages/tui`    | `@tideview/tui`           | Private                                  |
| `packages/server` | `@tideview/server`        | Private                                  |
| `apps/web`        | `@tideview/web`           | Private                                  |
| `modules/<name>`  | `@tideview/module-<name>` | Private                                  |
| `packages/<name>` | `@tideview/<name>`        | Private (unless published intentionally) |
| `plugins/<name>`  | `@tideview/plugin-<name>` | Private                                  |

Use `workspace:*` (or `workspace:^`) for internal dependencies.

## Module structure convention

When a capability module is implemented:

```
modules/<name>/
├── src/
│   ├── domain/
│   ├── services/
│   ├── operations/
│   ├── schemas/
│   ├── selectors/
│   ├── hooks/
│   ├── types.ts
│   └── index.ts          # public API
├── tests/
├── package.json
├── tsconfig.json
└── README.md
```

Create internal folders only when needed. Export only through `package.json#exports` — never deep-import another workspace's `src/`.

## Plugin architecture

Each plugin will:

1. Declare capabilities against `@tideview/plugin-sdk`
2. Manage connections to the platform API / socket
3. Discover and normalize resources for modules
4. Stream events and translate errors into shared contract types
5. Remain free of UI and module-specific logic

Registration and lookup flow (future): `@tideview/plugin-registry` + `@tideview/contracts`.

## Public API boundaries

- **Apps** compose modules and wire plugins; they do not own business rules.
- **Modules** expose stable, versioned entrypoints; visualization **models** live here, not in renderers.
- **Packages** expose small, well-tested primitives (graph math, logging, transport).
- **Plugins** expose platform adapters behind SDK interfaces only.

## Server-side and security boundaries

- Privileged operations (sockets, host paths, engine credentials) stay in **plugins** and optional future server runtimes — not in browser bundles.
- Web apps must not bundle native FFI, container sockets, or unrestricted Node APIs.
- Transport layers (`@tideview/transport`, future) should enforce auth and capability checks at boundaries.

## Adding a new capability

1. Add or extend a **module** under `modules/<name>` with tests and a documented public API.
2. If platform-specific, extend or add a **plugin** — do not embed engine calls in modules or apps.
3. Share types through `@tideview/contracts`; register plugins via `@tideview/plugin-registry` when implemented.
4. Wire the module into **apps** through composition roots (DI), not cross-imports.
5. Run `pnpm verify:architecture` and full CI checks.

## Tooling

- **TypeScript:** `@tideview/typescript-config` (strict presets for Node, web, TUI).
- **Lint / format:** Biome at repository root.
- **Tasks:** Turborepo (`build`, `dev`, `typecheck`, `test`, `lint`).
- **Boundaries:** `@tideview/architecture-validator` — AST-based checks for workspace dependencies, import direction, deep imports, cycles, and web client/server boundaries (`pnpm verify:architecture`).

## Current foundation (v0.1.0)

- **`modules/runtime`** — composes `PluginRegistry` into `TideviewCore` (`initialize` / `dispose`).
- **`plugins/*`** — README-only slots (`docker`, `podman`, …); prior engine plugin code lives in Git history only.
- **Discovery** — not in the active tree; future modules/plugins reintroduce platform capabilities behind contracts.

## Planned layout

```
tideview/
├── apps/cli, apps/tui, apps/web, apps/server
├── modules/{runtime,platforms,containers,...}
├── packages/{contracts,plugin-sdk,...,typescript-config}
└── plugins/{docker,podman,containerd}   # README placeholders until implemented
```

Reserved directories use README-only placeholders until implementation begins. Do not add empty `package.json` files for scaffolding.
