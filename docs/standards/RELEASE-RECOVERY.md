# Release recovery

## Never

- Republish an existing npm version.
- Force-push `main` / `dev` without maintainer approval.
- Run `npm unpublish` for stable versions (use deprecation).

## Partial failures

| Failure                 | Recovery                                                               |
| ----------------------- | ---------------------------------------------------------------------- |
| npm OK, git tag missing | Create tag `tideview@<version>` + GitHub Release; **do not** republish |
| git OK, npm failed      | Retry publish same tarball with OIDC; verify version not on registry   |
| Wrong dist-tag          | `npm dist-tag` fix (authorized maintainer) + document                  |
| Bad stable release      | Deprecate + ship corrective **patch** version                          |

## CI / release PR

- Fix branch, re-run `pnpm validate`, open new Changeset if needed.
- Close broken release PR; Changesets regenerate on next `main` push.

## main ↔ dev sync

After hotfix on `main`, merge release PR into `dev` so versions and changelogs align.
