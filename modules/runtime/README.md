# @tideview/module-runtime

Composition module that exposes `createTideviewCore(registry)` — the UI-independent facade used by `apps/cli` and `@tideview/server`.

v0.1.0 wires plugin **lifecycle only** (`initialize`, `dispose`, `pluginCount`). Product capabilities (discovery, workloads, etc.) belong in future modules.
