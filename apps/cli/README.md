# tideview

Visualization-first container infrastructure for the terminal and local web dashboard.

## Requirements

- **Node.js** >= 20.11.0

Ink 6, React 19, Fastify loopback server, and embedded Vite web assets from `@tideview/brand`.

## Usage

```bash
tideview              # welcome TUI
tideview web          # local dashboard + API on loopback
tideview --version
tideview --help
```

Press **q** or **Esc** to exit the TUI.

## Development

From the monorepo root:

```bash
pnpm install
pnpm --filter tideview dev:tui
pnpm --filter tideview build
```

v0.1.0 architecture foundation: welcome surfaces only; register platform plugins in `apps/cli` bootstrap when integrations return.
