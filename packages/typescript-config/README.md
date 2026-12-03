# @tideview/typescript-config

Shared strict TypeScript presets for Tideview workspaces.

## Presets

| File           | Use case                                        |
| -------------- | ----------------------------------------------- |
| `base.json`    | Strict defaults for all packages                |
| `node.json`    | Node tooling and scripts                        |
| `library.json` | Compiled libraries (`declaration`, `sourceMap`) |
| `web.json`     | Vite / React SPAs                               |
| `tui.json`     | OpenTUI + React TUI apps                        |

Extend in consumer `tsconfig.json`:

```json
{
	"extends": "@tideview/typescript-config/web.json"
}
```
