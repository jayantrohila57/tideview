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
