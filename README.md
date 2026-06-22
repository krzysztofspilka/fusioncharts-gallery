# FusionCharts Demo Catalog

An interactive, FusionCharts-branded chart gallery built with Next.js 16 (App
Router), React 19 and Tailwind CSS 4. Every chart is a real, themeable
FusionCharts render with copy-paste code, an accessible data table and a CodePen
export. The landing page is a searchable gallery; each chart has its own
statically generated detail page at `/c/<slug>`.

> Unofficial demo. The logo mark and palette are Fusion-inspired originals, not
> official brand assets. Charts show the FusionCharts trial watermark until a
> licensed build is installed.

## Quick start

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Other scripts:

| Script             | What it does                                    |
| ------------------ | ----------------------------------------------- |
| `pnpm dev`         | Dev server with hot reload (127.0.0.1:3000)     |
| `pnpm build`       | Production build (static-generates every chart) |
| `pnpm start`       | Serve the production build                      |
| `pnpm lint`        | ESLint                                          |
| `pnpm typecheck`   | `tsc --noEmit`                                  |
| `pnpm test:e2e`    | Playwright tests (desktop + mobile)             |

Before pushing, run the three gates: `pnpm lint && pnpm typecheck && pnpm test:e2e`.

## How it works

The whole site is **catalog-driven**. [`src/lib/catalog.ts`](src/lib/catalog.ts)
is the single source of truth — routes, the gallery, the sidebar, breadcrumbs,
prev/next, SEO metadata and "related demos" all derive from it. You rarely touch
routing or layout code; you add data.

```
src/
  app/
    layout.tsx          # <html>, theme-init script, AppShell
    page.tsx            # gallery landing (/)
    c/[slug]/page.tsx   # one chart detail page (SSG)
    globals.css         # design tokens + base layer + brand classes
  components/            # flat — one file per UI piece
    AppShell · TopBar · Sidebar · Gallery · MiniGlyph
    ChartFrame · FusionChart · DetailNav · Icon · theme
  lib/
    catalog.ts          # chart model + helpers (source of truth)
    chart-build.ts      # sample data + buildChart() + dataSummary()
    chart-export.ts     # code snippet + CodePen export
    fusion.ts           # lazy, per-route FusionCharts pack loader
    skins.ts            # chart theming (dark/light) + palette
    cn.ts               # className join helper
```

Key decisions:

- **Theming** is a single `<html data-theme>` attribute. Switching it re-skins
  charts in place via a `dataSource` prop change — no remount, no flash. State
  is read with `useSyncExternalStore` ([`theme.tsx`](src/components/theme.tsx)).
- **Performance**: detail pages are statically generated; FusionCharts packs
  load lazily per route ([`fusion.ts`](src/lib/fusion.ts)); chart containers
  reserve space with `aspect-ratio` so CLS stays at 0.
- **Styling** is Tailwind utilities over CSS-variable tokens. No inline styles —
  brand chrome lives in `.brand-header` / `.btn-mint` in `globals.css`.

## Add a new chart

Everything below is just data — no routing or layout changes needed. Note the
split: `slug` is the **friendly URL** (`/c/column-chart`) while `type` is the
**FusionCharts alias** (`column2d`). The builders and glyph key on `type`, so URL
slugs can change freely.

1. **Catalog** — add a `live({ ... })` entry to the right group in
   [`src/lib/catalog.ts`](src/lib/catalog.ts): friendly `slug`, `title`,
   FusionCharts `type` alias, `packs`, `shape`, `blurb`, `description`, `tags`,
   `useCases`.
2. **Builder** — add a `case` (keyed by the `type` alias) to `buildChart` in
   [`src/lib/chart-build.ts`](src/lib/chart-build.ts) returning
   `{ type, dataSource }`. Reuse a sample dataset or add one to `BASE`.
3. **Data table** — add a matching `case` to `dataSummary` (same file) for the
   accessible summary.
4. **Preview glyph** — map the `type` alias to a glyph `kind` in
   [`src/components/MiniGlyph.tsx`](src/components/MiniGlyph.tsx).
5. **New pack?** If the chart needs a FusionCharts pack not yet wired, add it to
   `PACK_LOADERS` in `fusion.ts` and `PACK_IMPORT` / `PACK_CDN` in
   `chart-export.ts`.

DX niceties for users: **⌘K** command palette, **`?`** keyboard-shortcut sheet,
**`[` / `]`** prev/next, and a **Shuffle** button that reseeds the sample data.

The route, gallery tile, sidebar entry, prev/next, code snippet and CodePen
export all appear automatically. Add a smoke assertion for the new slug in
[`tests/catalog.spec.ts`](tests/catalog.spec.ts) if it uses a new pack.

To stage a chart that isn't ready, add it with `soon(...)` instead of `live(...)`
— it shows as a disabled, honestly-labelled entry.

## Testing

Playwright runs on Chromium (desktop) and Pixel 7 (mobile). Coverage:
rendering across all four packs, theme toggle, code tab, gallery + sidebar
search, prev/next, data summary, a console-error sweep, and axe accessibility
checks. Add to [`tests/catalog.spec.ts`](tests/catalog.spec.ts).

## Deploy

```bash
pnpm build && pnpm start    # production server on http://localhost:3000
```

The server gzip-compresses responses (`compress: true`). For a static host,
`pnpm build` output under `.next` can be served by any Node host that runs
`next start`.
