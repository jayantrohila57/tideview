# Changesets

[Tideview](https://github.com/jayantrohila57/tideview) uses [Changesets](https://github.com/changesets/changesets) for **independent workspace versioning**.

## When to add a Changeset

After `pnpm validate` passes, add a Changeset when a change has **release impact** on any versioned workspace — especially the published **`tideview`** CLI.

```bash
pnpm changeset
```

Choose the semver bump (patch / minor / major; use minor for intentional breaking changes before 1.0.0) and write a user-facing changelog summary.

## When **not** to add a Changeset

Document a **no release** assessment instead (see [VERSIONING.md](../docs/standards/VERSIONING.md)):

```bash
# edit .release-impact/no-release.json when impact is none
pnpm verify:release-impact
```

Examples: internal refactors with no observable CLI change, docs-only edits, CI-only changes that do not affect published artifacts.

## Commands

| Command                  | Purpose                                   |
| ------------------------ | ----------------------------------------- |
| `pnpm changeset`         | Create a new changeset file               |
| `pnpm changeset:status`  | Show pending releases                     |
| `pnpm version:packages`  | Apply versions (release PR / maintainers) |
| `pnpm verify:changesets` | Validate changeset files and policy       |

Versions are **not** bumped during normal feature commits. Release maintainers apply `pnpm version:packages` via the release PR workflow.
