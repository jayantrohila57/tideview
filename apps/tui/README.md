# tideview

Visualization-first container management for the terminal.

**Tideview** helps you see what you're running across container platforms through a plugin-driven architecture. This release ships the terminal UI foundation only.

## Requirements

- **Bun** >= 1.3.14 (recommended), or
- **Node.js** >= 26.4.0 with native FFI (`node --experimental-ffi`)

OpenTUI bundles platform-specific native libraries as optional dependencies at install time.

## Install

```bash
npm install -g tideview
npx tideview --help
```

## Usage

```bash
tideview              # launch the welcome screen
tideview --version
tideview --help
```

Press **q** or **Esc** to exit the UI. **Ctrl+C** also exits and restores the terminal.

## Development

From the monorepo root:

```bash
pnpm install
pnpm --filter tideview dev
pnpm --filter tideview build
```
