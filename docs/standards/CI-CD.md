# CI/CD

Tideview separates **development CI**, **stable compatibility**, **stable publication**, and **manual canary** pipelines. Local **Lefthook** still runs full `pnpm validate` twice on every commit.

## Workflow map

| File                       | Trigger                              | Purpose                                               |
| -------------------------- | ------------------------------------ | ----------------------------------------------------- |
| `ci.yml`                   | PRs; push `main` / `dev`             | Development quality + optional release verification   |
| `compatibility-stable.yml` | `workflow_call`; `workflow_dispatch` | OS × Node runtime matrix (stable only)                |
| `pr-title.yml`             | PR events                            | Conventional PR titles                                |
| `release-version.yml`      | push `main`                          | Changesets version PR                                 |
| `release-publish.yml`      | manual `PUBLISH`                     | Compatibility matrix → validate → pack → npm `latest` |
| `canary.yml`               | manual                               | Canary snapshot on `dev`; npm `canary` tag optional   |

## Development CI (`ci.yml`)

| Job                                      | When                                      | Command / scope                                                               |
| ---------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------- |
| `quality (ubuntu, node 22)`              | Always                                    | Full `pnpm validate`                                                          |
| `Release verification (ubuntu, node 22)` | Release paths **or** push to `main`/`dev` | `release:check`, `release:dry-run`, `release:canary:dry-run` (single install) |
| **`CI required`**                        | Always                                    | Aggregate gate for branch protection                                          |

**Not** run on every PR: full Linux/macOS/Windows × Node 20/22 matrix (reserved for stable).

### Path filter (release-sensitive)

Changes under `apps/cli`, `apps/web`, `packages/tui`, `packages/server`, other `packages/`, lockfile, Changesets, workflows, etc. trigger **Release verification**. Docs-only PRs skip release dry-runs.

### Caching and concurrency

- **pnpm**: `setup-node` cache.
- **Turbo**: `.turbo` keyed by `pnpm-lock.yaml` and `${{ github.sha }}` on `quality`; **release-verify** restores the same key.
- **Concurrency**: `ci-${{ github.ref }}` cancels outdated PR runs.

### Required status check

Configure **one** required check: **`CI required`**.

Optional: **`Conventional PR title`** from `pr-title.yml`.

## Stable compatibility (`compatibility-stable.yml`)

| Matrix                                  | Command                                    |
| --------------------------------------- | ------------------------------------------ |
| ubuntu / macos / windows × Node 20 / 22 | `pnpm validate:runtime` (`build` + `test`) |

**Invoked:**

1. Automatically before stable publish when `release-publish.yml` input is `PUBLISH`.
2. Manually via **Actions → Compatibility (stable) → Run workflow**.

Aggregate job inside the reusable workflow: **`Compatibility required`**.

## Stable publication (`release-publish.yml`)

1. **Compatibility** matrix (all legs green).
2. **Publish** job: `pnpm validate`, `release:check`, `release:pack`, tarball SHA smoke, `npm publish` with **provenance** and tag **`latest`**.
3. Uses validated tarball (`TIDEVIEW_RELEASE_SKIP_PACK`) — no repack after approval.
4. Environment: `npm-publish-stable`; trusted publishing workflow filename: **`release-publish.yml`**.

## Manual canary (`canary.yml`)

- Checkout **`dev`**; full `pnpm validate` on Ubuntu Node 22 only (no full matrix).
- Ephemeral Changesets snapshot; pack with `TIDEVIEW_RELEASE_CHANNEL=canary`.
- Publish only when `dry_run=false` and confirm `CANARY`; tag **`canary`**.
- Environment: `npm-publish-canary`.

## Wall-clock comparison

| Model                      | Typical PR (docs only)                        | Release-touching PR                                                     |
| -------------------------- | --------------------------------------------- | ----------------------------------------------------------------------- |
| **Legacy matrix CI**       | 6× full `pnpm validate` + queued release jobs | Same                                                                    |
| **Current development CI** | 1× `validate` (~2–3 min)                      | 1× `validate` + 1× release verify (~5–8 min parallelized after quality) |
| **Stable publish**         | —                                             | + compatibility matrix (~10–15 min) before publish                      |

Update timings from Actions after merge.

## Failure handling

| Failure                 | Action                                                                 |
| ----------------------- | ---------------------------------------------------------------------- |
| `CI required` red       | Fix code; push; do not merge. Never `--no-verify`.                     |
| Release verify red      | Fix packaging/build graph (`turbo … --filter=...tideview`); re-run CI. |
| Compatibility red       | Fix OS/Node-specific test or build; re-run publish workflow.           |
| Publish partial failure | See [RELEASE-RECOVERY.md](./RELEASE-RECOVERY.md).                      |

## Solo maintainer branch protection (configure on GitHub)

Apply to **`main`** and **`dev`**:

- Require pull request before merge.
- Require status check: **`CI required`**.
- Require linear history (squash or rebase merge).
- Block force pushes and branch deletion.
- **Do not** require approving reviews (solo-safe).

After foundation merge, add **`dev`** branch aligned with `main`.
