# Modules

Independent **product capabilities** consumed by applications.

**Planned package name:** `@tideview/module-<directory-name>` (private until explicitly published).

Modules own domain logic, schemas, services, and runtime-agnostic hooks. They do not depend on apps, concrete plugins, or rendering stacks.

See [ARCHITECTURE.md](../ARCHITECTURE.md) for structure and dependency rules.
