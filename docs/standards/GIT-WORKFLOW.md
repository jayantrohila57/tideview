# Git workflow

## Branches

| Branch               | Role                                                 |
| -------------------- | ---------------------------------------------------- |
| `main`               | Stable; release PRs; npm `latest`                    |
| `dev`                | Integration; canary source (create when team adopts) |
| `feat/*`, `fix/*`, … | Short-lived work branches                            |

## Commit workflow (mandatory)

1. **Review** — scope, boundaries, no stray edits.
2. **Initial `pnpm validate`** — must pass fully.
3. **Release impact** — Changeset or `.release-impact/no-release.json`.
4. **Final validate** — same tree you will commit.
5. **Conventional Commit** — hooks enforce via `commitlint` + Lefthook.

Principle: **No validation, no commit. No release assessment, no commit.**

## Hooks (Lefthook)

| Hook         | Action                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------- |
| `pre-commit` | `pnpm validate:commit:initial` → `pnpm verify:release-impact` → `pnpm validate:commit:final` |
| `commit-msg` | Conventional Commits                                                                         |
| `pre-push`   | `pnpm verify:versions` only (full validation runs on pre-commit)                             |

`pnpm validate:staged` runs the same pre-commit validation sequence manually.

For **no-release** commits, stage an updated `.release-impact/no-release.json` with `stagedFingerprint` matching staged impact paths (`pnpm run release:cli print-no-release-hint` while files are staged).

Install: `pnpm install` (`prepare` runs `lefthook install`). **Do not use `--no-verify`.**

## GitHub protection (configure manually)

Documented required checks for `main` / `dev`:

- `Validate (ubuntu-latest, Node 22)` (or matrix equivalent)
- `Release policy (ubuntu)`
- `Conventional PR title` (when using PR flow)

Solo maintainers: avoid review rules that block self-merge; still require CI.

See [CI-CD.md](./CI-CD.md).
