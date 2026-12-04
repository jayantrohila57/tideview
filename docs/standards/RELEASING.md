# Releasing

## Registry status

**Published:** [`tideview@0.0.1`](https://www.npmjs.com/package/tideview) on npm with dist-tag **`latest`**.

| Evidence                              | Value                                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Published commit (`main`)             | `ffbebdef5f98cc89346ec8f6dc9bf111780e8338`                                                        |
| GitHub Release                        | [`v0.0.1`](https://github.com/jayantrohila57/tideview/releases/tag/v0.0.1)                        |
| Stable publish workflow               | [Actions run 47264212450](https://github.com/jayantrohila57/tideview/actions/runs/47264212450)    |
| Tarball SHA-256 (`.release-artifact`) | `56b575643c3791f78fadbab8a0a7241d79fca8616d2aef48de70673731873115`                                |
| npm `dist.shasum`                     | `ca73c8d5ade8bcd73d039e834938e33f4b88371f`                                                        |
| npm `dist.integrity`                  | `sha512-mfrskb9hiBdvOmQEnk22k1k2Fh4bCxY/KKKS75MEwbMNKAfE4bS460JX6FNzwKqob0T7grqw9RgpjkznkQsBHw==` |
| Provenance                            | npm provenance attestation on `0.0.1` (`dist.attestations` present on registry)                   |

The npm shasum/integrity match the tarball produced in that workflow (see **Publish (guarded)** job log). Registry propagation after `npm publish` can lag one to several minutes; poll with `npm view tideview@0.0.1 version --prefer-online` before treating `E404` as failure.

## Engineering foundation

Release tooling, CI/CD split, branch protection (`main` / `dev`), Changesets, Lefthook validation, and first stable publish are **complete**. Further **product work** happens on **`dev`** via PRs; do not restructure CI/CD or add release tooling without an explicit request.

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
3. Merge release PR after **`CI required`** is green.
4. **`release-publish.yml`** — `workflow_dispatch`, input `PUBLISH`, environment `npm-publish-stable`.
5. After publish, create an annotated Git tag **`v<semver>`** and a **GitHub Release** at the published commit (first release: `v0.0.1` at `ffbebde`).

## Canary workflow

- Source branch: **`dev`**.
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

## npm authentication: OIDC trusted publishing

### Workflow audit (OIDC-ready)

| Check                                 | `release-publish.yml`                                | `canary.yml`                           |
| ------------------------------------- | ---------------------------------------------------- | -------------------------------------- |
| `permissions.id-token: write`         | Yes                                                  | Yes                                    |
| `permissions.contents`                | `write` (stable)                                     | `read` (canary)                        |
| `actions/setup-node` + `registry-url` | Yes (Node **22**)                                    | Yes (Node **22**)                      |
| Publish command                       | `npm publish <tarball> --access public --provenance` | Same                                   |
| GitHub Environment                    | `npm-publish-stable` (branch: **main**)              | `npm-publish-canary` (branch: **dev**) |
| Auth today                            | `NODE_AUTH_TOKEN` from environment secret            | Same when publishing                   |
| Concurrency                           | `npm-publish-tideview`                               | Same                                   |

**Supported in CI publish jobs:** Node **22.x** (Active LTS on `ubuntu-latest`). **npm CLI** is the version bundled with that Node release on the runner.

**Compatibility matrix** (stable only) uses Node **20** and **22** with `pnpm validate:runtime` — not the publish job itself.

**Trusted publishing:** `--provenance` uses OIDC from GitHub Actions when the npm package has a matching trusted publisher. A **legacy `NPM_TOKEN`** also works (used for the first `0.0.1` publish). After OIDC is verified on a real publish, remove the token secret — do not revoke the token until a **non–dry-run** publish succeeds **without** `NPM_TOKEN`.

Dry-runs (`release:dry-run`, canary default) do **not** prove OIDC; they never call `npm publish`.

### Manual: configure trusted publishers on npm

Account: **jayantrohila57**. Package: **`tideview`**.

1. Sign in to [npmjs.com](https://www.npmjs.com/) → **Packages** → **tideview** → **Settings** (or package access settings).
2. Open **Trusted publishers** (or **Publishing access** → **GitHub Actions**).
3. **Add trusted publisher** for stable:
   - **Organization / user:** `jayantrohila57`
   - **Repository:** `tideview`
   - **Workflow filename:** `release-publish.yml` (exact filename, not the workflow display title)
   - **Environment name:** `npm-publish-stable` (must match the workflow `environment:` key)
4. **Add trusted publisher** for canary:
   - Same repository
   - **Workflow filename:** `canary.yml`
   - **Environment name:** `npm-publish-canary`
5. Save. Do **not** remove `NPM_TOKEN` from GitHub until you run a **real** publish (e.g. next patch) with token unset/removed from the workflow env and confirm success in the Actions log (`npm notice` provenance line, package version on registry).
6. Optional hardening: narrow trusted publisher to the environments above only (already enforced on GitHub by environment branch policies).

Reference: [npm trusted publishing](https://docs.npmjs.com/trusted-publishers).

## Placeholder version `0.0.0-stage`

The registry still lists **`0.0.0-stage`** (“Temporary package placeholder for staged publishing”) under the same package name. **`latest` points to `0.0.1`**, so installs are correct.

| Action                                                     | Recommendation                                                     |
| ---------------------------------------------------------- | ------------------------------------------------------------------ |
| Unpublish `0.0.0-stage`                                    | **Not required** — optional; npm unpublish windows are restrictive |
| `npm deprecate tideview@0.0.0-stage "Superseded by 0.0.1"` | **Optional** — reduces confusion if anyone pins the placeholder    |

Do not remove the placeholder without owner approval; it does not affect `latest`.

## Interactive TUI smoke

`release:dry-run` runs **PTY** checks via `script(1)` on **Linux and macOS**, with a **python3 `pty` fallback** when `script(1)` transcripts are empty on GitHub Actions. **Windows** logs an explicit skip. Tests target the **installed tarball**, not monorepo source.
