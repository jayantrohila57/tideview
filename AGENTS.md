# Agent guide — Tideview monorepo

Tideview is **visualization-first** and **plugin-driven**. Do not add container runtime logic, topology graphs, or management APIs unless explicitly requested.

## Workspace layers

| Layer    | Path         | May depend on              |
| -------- | ------------ | -------------------------- |
| Apps     | `apps/*`     | modules, packages, plugins |
| Modules  | `modules/*`  | packages only              |
| Packages | `packages/*` | packages only              |
| Plugins  | `plugins/*`  | packages only              |

**Apps compose; they do not own domain rules.**

## Applications

- **`tideview`** (`apps/tui`) — public npm CLI. **Ink 6 + React 19** on **Node.js >= 20.11**. Terminal styling follows the **termcn** / Ink component pattern (no Portcn dependency; no OpenTUI/Bun/FFI).
- **`@tideview/web`** (`apps/web`) — private **Next.js 15 App Router**, shadcn/ui, Tailwind v4, Lucide.

Shared copy: `@tideview/brand`.

## Agent requirements (commits and releases)

1. **Inspect** the repository (layout, CI, changesets, hooks) before editing.
2. **Respect** architectural boundaries (`pnpm verify:architecture`).
3. **Never** bypass validation (no blanket `biome-ignore`, no `--no-verify`, no weakened TypeScript).
4. Run **`pnpm validate`** before proposing a commit.
5. **Assess semver impact** — add a Changeset (`pnpm changeset`) or update `.release-impact/no-release.json`.
6. Run **`pnpm verify:release-impact`** after release-impact metadata changes.
7. Run **`pnpm validate` again** on the final tree.
8. **Commit** only with Conventional Commit messages when checks pass.
9. **Never publish**, push, tag releases, or change GitHub/npm settings without explicit user approval.
10. **Report failures honestly** — do not claim checks passed if they were not run.

## Validation

```bash
pnpm validate
```

Includes architecture, Biome (`pnpm check`), typecheck, build, tests, Changesets policy, and version policy. See `docs/standards/CODE-QUALITY.md` and `docs/standards/VERSIONING.md`.

## CI/CD (remote)

- **Development PRs:** `.github/workflows/ci.yml` runs full `pnpm validate` once (Ubuntu, Node 22). Release-touching changes also run release dry-runs. Required check: **`CI required`**.
- **Stable publish:** `release-publish.yml` runs the full OS × Node matrix (`compatibility-stable.yml`), then validate, pack, and npm publish with provenance.
- **Canary:** manual `canary.yml` from `dev`; tag `canary`.
- **Local commits** still require full pre-commit validation — CI does not replace hooks.

See `docs/standards/CI-CD.md`, `docs/standards/GIT-WORKFLOW.md`, and `docs/standards/RELEASING.md`.

Agents must **never** merge, publish, or change branch protection without explicit user approval.

## Engineering foundation (frozen)

Release tooling, CI/CD (`CI required`, stable matrix, canary/stable workflows), branch protection on **`main`** / **`dev`**, and **`tideview@0.0.1`** on npm are in place. **Product development** uses feature branches → **`dev`** → **`main`** with existing validation and Changesets. Do not expand CI/CD or release infrastructure unless explicitly requested.

## Boundaries enforced by tooling

- Workspace `package.json` dependency direction and cycles
- TypeScript AST: imports, path aliases, deep `@tideview/*/src` paths, cross-workspace relatives
- Client components (`"use client"`) in web must not import Node builtins

## Do not

- Import across workspace source trees (use package exports + `workspace:*`).
- Add engine integrations or privileged sockets to the web bundle.
- Create empty `package.json` placeholders under `modules/` or `plugins/`.
- Bump versions manually in `package.json` — use Changesets.
- Publish or change `apps/tui` npm settings without explicit approval.
- Depend on **Portcn** or any external product codebase.
