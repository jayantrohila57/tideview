# tideview

Visualization-first container management for the terminal.

**Tideview** helps you see what you're running across container platforms through a plugin-driven architecture. This release ships the terminal UI foundation only.

## Requirements

- **Node.js** >= 20.11.0

The CLI is built with **Ink 6**, **React 19**, and shared copy from `@tideview/brand` (inlined into the published bundle). No Bun, OpenTUI, or native FFI.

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

Production build: `node scripts/build.mjs` (esbuild → `dist/main.js`).
