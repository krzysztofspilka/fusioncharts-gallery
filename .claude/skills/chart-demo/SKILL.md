---
name: chart-demo
description: Use when adding or changing a chart demo page under /demos/charts or /demos/stock, its builder, its Code tab snippets (React, TypeScript, Angular, Svelte, JavaScript, HTML), its AI prompt tab, its live controls or its phone layout.
---

# Chart demo pages

A demo is one catalog entry, one builder and one content entry. The page around it, `src/components/charts/ChartDemoPage.astro`, is shared.

## Where things live

- **Catalog:** `src/lib/catalog/groups/<group>.ts` holds the slug, title, FusionCharts `type`, blurb (40 characters or fewer) and tags. Optional fields such as `phoneAspect`, `ratio`, `minWidth` and `family` shape it further; `README.md` lists them all.
- **Page copy:** `src/lib/catalog/content/<group>.ts` holds "About this chart" and "Where it works best".
- **Builders:** `src/lib/builders/*.ts`. A `Builder(ctx)` returns `{ config, table, code?, ...cited(set) }`. `ctx.mode` is "light" or "dark": the chart theme the reader picked, which isn't always the site theme. Every builder must read well in both.
- **Real data:** `src/lib/real-data/`; see the `real-world-data` skill.
- **The card:** `src/components/charts/ChartFrame.tsx` holds the chart and the data summary.
  - `FrameParts.tsx` is the toolbar that chart pages, map examples and the Map explorer share: the Preview, Code and Install tabs, the chart theme menu, share and fullscreen.
  - `ChartTheme.tsx` is the chart theme menu: Nova Dark, the default, then Nova Light and Auto, which follows the site. The choice is kept in localStorage `fc-chart-theme`.
  - `FusionChart.tsx` renders the chart, and `LiveControls.tsx` renders Spin, Play, Reset and similar into the toolbar's `[data-live-controls]` slot.
- **Code tab:** `src/lib/chart-export.ts` writes every tab from one model. `FRAMEWORKS` there sets the order: React, TypeScript, Angular, Svelte, JavaScript, HTML, then AI prompt.
  - `src/lib/react-snippet.ts` and `src/lib/svelte-snippet.ts` hold each wrapper's import and setup.
  - `src/lib/ai-prompt.ts` writes the AI prompt tab: a short Markdown brief an AI coding assistant can rebuild the chart from.
  - `src/lib/code-framework.ts` keeps the picked framework for every card on the page.
- **Install tab:** also `src/lib/chart-export.ts`, for npm, pnpm, yarn and the CDN.

## Rules

- **Code tab snippets** must be valid JavaScript and strict TypeScript at once, with no comments, and must reproduce the chart exactly.
  - `tests/code-tab.spec.ts` compares them with the chart.
  - `tests/react-snippets.spec.ts` compiles the React and TypeScript files and checks the Svelte ones.
  - `tests/catalog-data.spec.ts` checks every tab of every demo is complete.
  - `tests/unit/ai-prompt.test.ts` checks the AI prompt.
- **The AI prompt** comes from the same model as the code, so a chart change reaches it by itself. Don't write a prompt by hand for one demo.
- **Charts are colourful:** never one colour for a whole chart; a single series takes the palette per point.
- **Interactive charts say how to use them.** A draggable chart shows a short instruction and a Reset button in the live controls slot. Don't rely on FusionCharts' own menus, which don't follow the site's themes.
- **Copy:** sentence case, short sentences, never 3 or more items listed in one sentence, no "·" separators, no real brands as subjects.
- **Phones:**
  - check every demo at 390 px. Drawn demos fit the card width with the caption clear;
  - charts that need width set `minWidth`, and only then scroll inside the card, with the title shown above it;
  - legends must not run into the FusionCharts trial notice.
- **Sources** appear at the end of the page, in a collapsed "Sources" section, from the builder's `sources` and `note`.
- **The data summary is real HTML.** The build writes the table into the page, so readers without JavaScript and AI crawlers get the numbers. Keep it that way.

## Checks

Run `pnpm typecheck`, `pnpm lint`, `pnpm knip` and `pnpm test:unit`, then:

```bash
PORT=4321 pnpm exec playwright test tests/demos.spec.ts tests/code-tab.spec.ts tests/react-snippets.spec.ts tests/catalog-data.spec.ts --project=chromium
```

Then follow the `verify-ui` skill, and refresh the gallery tile with the `gallery-tiles` skill.

The demo's Markdown twin, for AI agents, is written from the same catalog entry and builder. Open `http://localhost:4321/demos/charts/<slug>.md`, or the `/demos/stock/` one, and check it shows the new data with its sources.
