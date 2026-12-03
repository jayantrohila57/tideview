# @tideview/typescript-config

Shared strict TypeScript presets for Tideview workspaces.

## Presets

| File           | Use case                                        |
| -------------- | ----------------------------------------------- |
| `base.json`    | Strict defaults for all packages                |
| `node.json`    | Node tooling and scripts                        |
| `library.json` | Compiled libraries (`declaration`, `sourceMap`) |
| `web.json`     | Shared strict options for browser / SPA tooling |
| `next.json`    | Next.js App Router                              |
| `tui.json`     | Ink + React TUI apps                            |

Extend in consumer `tsconfig.json`:

```json
{
	"extends": "@tideview/typescript-config/web.json"
}
```

## Path alias `@/` (apps)

Application code should use the **`@/`** import alias for files inside the app (not cross-workspace source trees). Set it in the app’s own `tsconfig.json` (paths are resolved relative to that file):

```json
{
	"compilerOptions": {
		"baseUrl": ".",
		"paths": {
			"@/*": ["./*"]
		}
	}
}
```

`@tideview/web` follows this pattern. Next.js and Biome treat `@/…` as a path alias; `@tideview/architecture-validator` resolves aliases via the package `tsconfig.json` when checking workspace boundaries.
