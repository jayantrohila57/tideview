# Versioning

Tideview uses [Semantic Versioning 2.0.0](https://semver.org/) with **independent workspace versions** managed by [**Changesets**](https://github.com/changesets/changesets).

## Authority

| Mechanism                             | Role                                       |
| ------------------------------------- | ------------------------------------------ |
| **Changesets**                        | Authoritative semver bumps and changelogs  |
| **Conventional Commits**              | Commit/PR semantics (not version bumps)    |
| **`.release-impact/no-release.json`** | Machine-readable **no release** assessment |

Do **not** edit `version` fields during normal development commits. Use `pnpm changeset` or update the no-release file when appropriate.

## Pre-1.0 (`tideview@0.x`)

| Change                         | Bump                             |
| ------------------------------ | -------------------------------- |
| Compatible fix                 | patch                            |
| New capability                 | minor                            |
| Intentional break before 1.0.0 | minor + migration notes          |
| 1.0.0                          | Explicit stability decision only |

## Workspaces

| Path         | Package              | Visibility      | Initial version |
| ------------ | -------------------- | --------------- | --------------- |
| Root         | `@tideview/monorepo` | private `0.0.0` | —               |
| `apps/tui`   | `tideview`           | **public npm**  | `0.0.1`         |
| `apps/web`   | `@tideview/web`      | private         | `0.0.0`         |
| `packages/*` | `@tideview/<name>`   | private         | `0.0.0`         |

## Commands

```bash
pnpm changeset
pnpm changeset:status
pnpm version:packages    # maintainers / release PR only
pnpm verify:changesets
pnpm verify:versions
pnpm verify:release-impact
```
