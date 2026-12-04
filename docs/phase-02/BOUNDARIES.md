# Phase 02 — Boundaries (architecture foundation)

## Composition

| Layer             | Responsibility                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------- |
| `apps/cli`        | CLI routing, `PluginRegistry` wiring, `createTideviewCore()` via `@tideview/module-runtime` |
| `modules/runtime` | Map registry → `TideviewCore` lifecycle only                                                |
| `packages/tui`    | Ink welcome presentation                                                                    |
| `apps/web`        | Vite SPA welcome inside COSS shell                                                          |
| `packages/server` | Loopback Fastify API + static SPA hosting                                                   |

Apps and UI packages **do not** import plugins directly. Platform plugins are **not** bundled in v0.1.0; the registry starts empty.

## Security

- API routes (except `/api/health` and `/api/session`) require Bearer session token on loopback.
- `Host` and `Origin` checks mirror the prior Phase 02 server hardening.

## Tests

- Plugin registry and runtime module: in-memory fixture plugins.
- Transport: ephemeral unix socket fixture (no Docker/Podman required).
