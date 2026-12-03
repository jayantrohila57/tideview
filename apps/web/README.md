# @tideview/web

Tideview web workspace — visualization-first infrastructure UI (foundation release).

**Private** npm package — not published to the registry.

## Stack

Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Lucide, next-themes. Branding via `@tideview/brand`.

## Scripts

```bash
pnpm --filter @tideview/web dev
pnpm --filter @tideview/web build
pnpm --filter @tideview/web typecheck
```

From the monorepo root, `pnpm dev` runs persistent `dev` tasks (TUI and web).
