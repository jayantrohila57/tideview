# Code quality standards

Tideview enforces production-grade quality from the root of the monorepo. **Biome 2.6.10** (latest stable at time of adoption) is the single source of truth for formatting, linting, and import organization. TypeScript strict mode and `@tideview/architecture-validator` supplement rules Biome cannot express.

## Biome configuration

- **Location:** root [`biome.json`](../../biome.json) only (no nested configs).
- **Schema:** `$schema` points at `./node_modules/@biomejs/biome/configuration_schema.json` (same version as the installed `@biomejs/biome` package; avoids remote schema download in the editor).
- **Preset:** `linter.rules.preset: "all"` with every non-nursery group elevated to **`error`** severity via group presets.
- **Domains:** `react`, `next`, `tailwind`, `types`, `project`, and `test` domains enabled where applicable for framework-aware rules and type-aware analysis.
- **TypeScript:** `noExplicitAny`, `noNonNullAssertion`, and `useImportType` at **error**; nursery `noFloatingPromises` and `noMisusedPromises` at **error**. Full strictness remains in `@tideview/typescript-config` (`strict`, `noUncheckedIndexedAccess`, unused locals/parameters, etc.).
- **Complexity:** cognitive complexity ≤ **15**; function length ≤ **100** lines (tests exempt).
- **Security:** `noSecrets` with entropy threshold **45** (default-oriented; avoids shadcn Tailwind false positives).
- **Tailwind:** `tailwind.stylesheet` points at `apps/web/app/globals.css`; CSS Tailwind directives parsing enabled; `noDuplicateClasses` assist enabled.
- **Formatting:** tabs, double quotes, semicolons always, trailing commas where valid, organize imports with grouped `:NODE:`, `:PACKAGE:`, `@/**`, other `:ALIAS:`, `:PATH:`.
- **Path alias `@/`:** configured per app in `tsconfig.json` (`@/*` → `./*`); architecture validation resolves aliases via TypeScript when checking workspace boundaries.

CI runs **`biome ci`** (format + lint + assist, no writes) via `pnpm check` with `--diagnostic-level=warn` so **info**-severity hints (e.g. style nits on vendored UI) do not flood the log; **warnings and errors** still fail the gate.

## Intentional rule exceptions

Exceptions are narrow and documented here — not silenced with blanket `biome-ignore` comments.

| Rule                                                                                                              | Adjustment                                     | Rationale                                                                                    |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `noDefaultExport`                                                                                                 | off                                            | Next.js App Router requires default exports for `layout.tsx` / `page.tsx`.                   |
| `noJsxLiterals`                                                                                                   | off                                            | Product copy is centralized in `@tideview/brand`; i18n layer not introduced yet.             |
| `noReactSpecificProps`                                                                                            | off                                            | Rule targets Solid/Qwik; React/Ink use legitimate `className` and DOM props.                 |
| `noTernary` / `noContinue`                                                                                        | off                                            | Harm readability in validator/CLI code without safety benefit at current scale.              |
| `useComponentExportOnlyModules` / `useExportsLast`                                                                | off                                            | Conflicts with Next.js and co-located UI modules.                                            |
| `useNamingConvention` / `useFilenamingConvention`                                                                 | off                                            | shadcn/ui and Next conventions use kebab-case paths and mixed export styles.                 |
| Framework-only correctness rules (`noSolidDestructuredProps`, `noReactNativeRawText`, `useQwikValidLexicalScope`) | off                                            | Not applicable to React/Ink/Next.js in this repo.                                            |
| `useImportExtensions`                                                                                             | off                                            | Compiled packages use `.js` in relative imports per `NodeNext`; Next/tui use bundler or tsx. |
| `noNodejsModules` / `noProcessGlobal`                                                                             | off in server paths override                   | Node builtins are required in `apps/cli`, `packages/*`, tests, and `.mjs` build scripts.     |
| `noBarrelFile`                                                                                                    | off for `packages/brand/src/index.ts`          | Small public API surface for brand constants.                                                |
| `noExportedImports` / `noExcessiveLinesPerFile` / `noMagicNumbers`                                                | off for `apps/web/src/components/ui/**`        | Vendored shadcn/ui primitives; re-export and sizing patterns are intentional.                |
| `noSecrets`                                                                                                       | off for `apps/web/src/components/ui/**`        | Generated shadcn strings trigger entropy false positives.                                    |
| `next-env.d.ts`                                                                                                   | linter + formatter off                         | Next.js generated types.                                                                     |
| Test files                                                                                                        | `noConsole`, `noExcessiveLinesPerFunction` off | Tests assert CLI output and temp fixtures.                                                   |

## Anti-bypass policy

- Do not add `biome-ignore` except for a documented, reviewed exception approved in this file.
- Do not downgrade severities to `warn` to merge failing work.
- Do not exclude `apps/`, `packages/`, or `modules/` sources from checks.
- Do not weaken TypeScript `strict` options to satisfy lint.
- Fix violations by refactoring or correcting types — not by disabling categories.

## Validation commands

| Command                    | Purpose                                                   |
| -------------------------- | --------------------------------------------------------- |
| `pnpm lint`                | Lint only (strict).                                       |
| `pnpm lint:fix`            | Apply safe lint fixes.                                    |
| `pnpm format`              | Write formatting.                                         |
| `pnpm format:check`        | Verify formatting.                                        |
| `pnpm check`               | Full Biome CI gate (format, lint, assist / import order). |
| `pnpm check:fix`           | Safe Biome fixes including import organization.           |
| `pnpm typecheck`           | Strict TypeScript across workspaces.                      |
| `pnpm verify:architecture` | AST workspace boundary validation.                        |
| `pnpm validate`            | Complete quality gate for merges.                         |

## Editor setup

VS Code / Cursor: install the Biome extension (`biomejs.biome` — see `.vscode/extensions.json`). Workspace `.vscode/settings.json` sets **format on save** (Biome formatter) and on save runs **`source.organizeImports.biome`** (import sort per root `biome.json` groups, including `@/**`) and **`source.fixAll.biome`**. Use `"always"` so these run without a separate editor opt-in.

## CI enforcement

GitHub Actions runs `pnpm validate`, which includes `pnpm check` (zero Biome diagnostics), architecture verification, typecheck, build, and tests. CI never runs `--unsafe` or `--write` fixes.
