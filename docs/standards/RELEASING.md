# Releasing

## Registry status

`tideview` is **not yet on npm** (verified during foundation setup). First publication target: **`tideview@0.0.1`**.

## Channels

| Channel           | dist-tag                  | Workflow file (npm trusted publishing)  |
| ----------------- | ------------------------- | --------------------------------------- |
| Stable            | `latest`                  | `.github/workflows/release-publish.yml` |
| Canary            | `canary`                  | `.github/workflows/canary.yml`          |
| Alpha / beta / rc | `alpha` / `beta` / `next` | Documented; no workflow yet             |

Stable and canary publication share the GitHub Actions concurrency group **`npm-publish-tideview`** (only one npm publish at a time).

## CI triggers (automation vs manual)

| Stage                  | When                                  | Workflow                        |
| ---------------------- | ------------------------------------- | ------------------------------- |
| Development quality    | Every PR; push `main`/`dev`           | `ci.yml` → `CI required`        |
| Release dry-runs       | Release paths or branch push          | `ci.yml` → Release verification |
| Cross-platform runtime | Stable publish only (or manual)       | `compatibility-stable.yml`      |
| Version PR             | Push `main`                           | `release-version.yml`           |
| Stable npm publish     | Manual `PUBLISH` after matrix + gates | `release-publish.yml`           |
| Canary npm             | Manual on `dev`                       | `canary.yml`                    |

PRs do **not** run the full OS × Node matrix; that runs before stable publication.

## Local validation

```bash
pnpm release:check              # policy, engines, manifest
pnpm release:pack               # build + npm pack + SHA-256 manifest (.release-artifact/)
pnpm release:dry-run            # pack + ignore-scripts + normal npm install smoke + PTY (Linux/macOS)
pnpm release:canary:dry-run     # isolated git worktree canary (pending + no-release scenarios)
```

Reuse a validated tarball in CI or locally:

```bash
export TIDEVIEW_RELEASE_SKIP_PACK=1
export TIDEVIEW_RELEASE_TARBALL=/path/to/tideview-0.0.1.tgz
export TIDEVIEW_RELEASE_TARBALL_SHA256=<from manifest>
pnpm release:dry-run
pnpm release:publish            # publishes the tarball path, not a rebuild
```

## Stable workflow

1. Merge validated work to `main` with consumed Changesets.
2. **`release-version.yml`** opens/updates the **Version Packages** PR (`pnpm version:packages`).
3. Merge release PR after full `pnpm validate`.
4. **`release-publish.yml`** — `workflow_dispatch`, input `PUBLISH`, environment `npm-publish-stable`.
5. Tag format: `tideview@<version>` (after successful publish).

## Canary workflow

- Source branch: **`dev`** (create when adopting git-flow).
- **`canary.yml`**: default **dry-run**; snapshot via `changeset version --snapshot` (ephemeral, not committed).
- Never publishes to `latest` or consumes stable Changesets from `main`.

## Publication guards

`pnpm release:publish` requires:

```bash
export TIDEVIEW_RELEASE_PUBLISH=1
export TIDEVIEW_RELEASE_TARBALL=...   # from pnpm release:pack / CI artifact metadata
export TIDEVIEW_RELEASE_TARBALL_SHA256=...
```

Prerelease versions cannot use `latest`. Private workspaces cannot publish.

## npm trusted publishing (OIDC)

Configure on [npmjs.com](https://www.npmjs.com/) for package **`tideview`** (use workflow **filenames**, not display titles):

1. **First-time package registration** (if `npm view tideview` is 404): run one authorized publish of `tideview@0.0.1` via `release-publish.yml` with legacy `NPM_TOKEN` in environment `npm-publish-stable`, or register the package name in the npm UI under the owning account.
2. Link the package to GitHub repository `jayantrohila57/tideview`.
3. Enable **Trusted publishers** → GitHub Actions:
   - Repository: `jayantrohila57/tideview`
   - Workflow filename: `release-publish.yml`
   - Environment: `npm-publish-stable` (recommended)
4. Repeat for canary: workflow filename **`canary.yml`**, environment **`npm-publish-canary`**.
5. Publishing uses `npm publish <tarball> --provenance` on **Node.js 22** (Active LTS) with `id-token: write`.

Supported Node.js for development and CI: **20.11+** and **22.x** (see `engines` in root and `apps/tui/package.json`).

**Do not publish during foundation setup without explicit approval.**

## Interactive TUI smoke

`release:dry-run` runs **PTY** checks via `script(1)` on **Linux and macOS**. **Windows** logs an explicit skip. Tests target the **installed tarball**, not monorepo source.
