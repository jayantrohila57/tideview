# CI/CD

## Workflows

| File                  | Trigger              | Purpose                                                             |
| --------------------- | -------------------- | ------------------------------------------------------------------- |
| `ci.yml`              | `push` main/dev, PRs | `pnpm validate` matrix; `release:dry-run`; `release:canary:dry-run` |
| `pr-title.yml`        | PR target events     | Conventional PR titles                                              |
| `release-version.yml` | push `main`          | Changesets **Version Packages** PR (no publish)                     |
| `release-publish.yml` | manual               | Stable npm publish (`PUBLISH` input)                                |
| `canary.yml`          | manual               | Canary dry-run / optional publish                                   |

## Concurrency

- CI: `ci-*` cancels in progress on new commits.
- Publish: shared group **`npm-publish-tideview`** on `release-publish.yml` and `canary.yml` (does not cancel in progress).

## Required local gates (`pnpm validate`)

```
verify:architecture → check → typecheck → build → test → verify:changesets → verify:versions
```

## Node.js

CI tests **Node 20 and 22** on Linux, macOS, and Windows for `validate`.
