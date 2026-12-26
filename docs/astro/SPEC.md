# Spec: fusion.com on Astro, phase 1

Phase 1 moved the FusionCharts demo site from Next.js 16 to Astro 7, one to one. Every page kept its look and behaviour. Only the addresses changed, and every old address redirects to its new one. The one new page was a blank home page at `/`. Phase 1 finished on 23 December 2026, and every success criterion below is met.

Since then:

- the home page has become a scroll story that ends at the Pale Blue Dot, described in [`../showcase/STORY.md`](../showcase/STORY.md);
- a Comparisons section sets FusionCharts beside other charting libraries, at `/comparisons`;
- a Data sources page shows how to create charts from data, whatever the source, at `/data-sources`. Its 21 data sources each have a live page at `/data-sources/<slug>`, where a reader tries one on sample data;
- an Integrations section shows FusionCharts with popular frontend tools, at `/integrations`, with a page for each at `/integrations/<tool>`;
- Netlify serves the site from `develop`, with real 301 redirects and a content security policy. Two small edge functions run there, and [`../runbook.md`](../runbook.md) describes both.

This site is the whole of fusioncharts.com. Its website pages and its docs came after phase 1, and forms are still to come. The blog stays on WordPress, outside this site.

## Who it is for

| Reader | What they need |
| --- | --- |
| Developers choosing a chart library | Fast demo pages with live charts and code to copy |
| The FusionCharts team | One codebase where every kind of page has an obvious home |
| Coding agents working in parallel | Clear file ownership and checks that prove the work |

## Tech stack

| Part | Choice | Version |
| --- | --- | --- |
| Framework | Astro, fully static output | 7.5.3 |
| Interactive parts | React islands through `@astrojs/react` | React 19.3, integration 7.1.11 |
| Styles | Tailwind CSS through `@tailwindcss/vite`, with the theme in `src/styles/global.css` | 4.3.5 |
| Language | TypeScript, strict, checked by `astro check` | 5.9.3 |
| Charts | `fusioncharts` and `react-fusioncharts`, loaded only in the browser | 4.3.0 and 4.2.0 |
| Unit tests | Vitest | 5.1 |
| Browser tests | Playwright, on desktop Chrome and a Pixel 7 | 1.66 |
| Lint and dead code | ESLint 10 with React and Astro rules, and knip | |
| Runtime | Node 24 or newer, as `.nvmrc` names, and pnpm 10 | |

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server on http://127.0.0.1:4321 |
| `pnpm build` | Static build into `dist/` |
| `pnpm preview` | Serves `dist/` on http://127.0.0.1:4322 |
| `pnpm typecheck` | `astro check`: types in every source file |
| `pnpm lint` | ESLint |
| `pnpm test:unit` | Vitest, in `tests/unit` |
| `pnpm test:e2e` | Playwright. It builds, then tests on `astro preview` |
| `pnpm knip` | Unused code and dependencies |

Two environment variables place the build. Set them at build time:

| Variable | Example | Default |
| --- | --- | --- |
| `SITE_URL` | `https://www.example.com` | `http://127.0.0.1:4321` |
| `SITE_BASE` | `/fusion` for a GitHub Pages project site | `/` |

Two more shape it. `SITE_INDEXING` decides whether crawlers may read the site, and `PUBLIC_FUSIONCHARTS_LICENSE` carries the FusionCharts licence key. [`../runbook.md`](../runbook.md) has the full list.

## Addresses

Pages are grouped by what they are for. The docs sit under `/docs`, demos under `/demos` and tools under `/tools`. The website's own pages sit at the top level.

| Page | Old address | New address |
| --- | --- | --- |
| Home | none | `/` |
| Scroll story, the home page in phase 1 | none | `/story` |
| Website pages, added after phase 1 | those of fusioncharts.com | `/products`, `/ai`, `/enterprise`, `/customers`, `/resources`, `/pricing` and the pages under them |
| Docs, added after phase 1 | `/dev/...` on fusioncharts.com | `/docs` and `/docs/<section>/<page>` |
| Charts gallery | `/` | `/demos/charts` |
| Chart demo | `/c/<slug>` | `/demos/charts/<slug>` |
| Stock gallery | `/stock` | `/demos/stock` |
| Stock demo | `/c/<slug>` | `/demos/stock/<slug>` |
| Maps overview | `/maps` | `/demos/maps` |
| Map browser | `/maps/browse` and `/maps?map=<alias>` | `/demos/maps/browse` and `/demos/maps/browse?map=<alias>` |
| Map example | `/maps/examples/<slug>` | `/demos/maps/examples/<slug>` |
| Dashboards gallery | `/dashboards` | `/demos/dashboards` |
| Dashboard | `/dashboards/<slug>` | `/demos/dashboards/<slug>` |
| Theme Editor | `/theme-editor` | `/tools/theme-editor` |
| Solutions | `/solutions` | `/solutions` |
| Comparisons, added after phase 1 | none | `/comparisons` and `/comparisons/<library>` |
| Data sources, added after phase 1 | none | `/data-sources` and `/data-sources/<slug>` |
| Integrations, added after phase 1 | none | `/integrations` and `/integrations/<tool>` |
| Draft | `/draft` | removed on 23 December 2026; its notes are in `docs/roadmap.md` |
| Gallery tile pictures | `/thumbs/<mode>/<slug>.svg` | unchanged |

Older addresses that the Next.js site already redirected keep working and now go straight to the final page:

| Old address | New address |
| --- | --- |
| `/off-the-charts` and `/advanced`, with or without `/<slug>` | `/demos/dashboards`, with or without `/<slug>` |
| `/dashboards/social-command` and `/dashboards/offshore-platform`, under each old root | `/demos/dashboards/social-monitoring` and `/demos/dashboards/offshore-wind` |
| `/chart-builder` | `/tools/theme-editor` |
| `/maps/examples` and `/demos/maps/examples` | `/demos/maps` |
| `/maps/examples/honeycomb-tile-map` | `/demos/charts/honeycomb-tile-map` |
| `/c/<former map demo>`, such as `/c/asia-map` | `/demos/maps/browse?map=asia` |

**How redirects work.** `src/lib/redirects.ts` lists every old address. On Netlify, the build turns the list into `dist/_redirects`, a forced 301 for each. For other hosts, `src/pages/[...legacy].astro` also writes a small page at each address this site used to have. A script on that page moves the reader on and keeps the query and the `#fragment`, so map names and Theme Editor share links survive. Without JavaScript, a refresh tag does the same.

**The old fusioncharts.com.** The website replaces fusioncharts.com, so its addresses redirect too. `src/lib/redirects/` holds them as plain lists, one for each kind of page. A rule can also cover a whole folder: its `from` ends in `/*`, and `:splat` in its `to` stands for the rest of the address. These addresses exist only as Netlify rules, because no other host is ever asked for them.

**Trailing slashes.** Addresses have none, as before. The build writes `/demos/charts` to `dist/demos/charts.html`. The host must serve `/x` from `x.html`. Most static hosts do this out of the box, GitHub Pages included. On nginx, add `try_files $uri $uri.html =404`.

## Where things live

```text
astro.config.ts           static output, React, Tailwind, SITE_URL and SITE_BASE
public/                   files served as they are, such as _headers and the share image
netlify/edge-functions/   on Netlify only: the Markdown twins' content type, and one data source page's sample feed
src/
  pages/                  one file per address; the folder path is the URL
    index.astro           /  (the home page), with the website's other pages beside it
    docs/                 the docs; their text is in src/content/docs/
    demos/                product demos, one folder per section
    tools/                tools that run in the browser
    solutions/            the Solutions gallery
    comparisons/          the Comparisons overview, the Dynamic Comparison and one page per library
    data-sources/         the Data sources overview and one page per data source
    integrations/         the Integrations overview and one page per integration
    404.astro             the "off the chart" page
    [...legacy].astro     one redirect page per address this site used to have
    thumbs/               gallery tile pictures, drawn at build time
  layouts/
    SiteLayout.astro      the page shell and its metadata
  components/
    site/                 the shell around every page, such as the header and footer
    nav/                  each section's sidebar: the static frame in Sidebar.astro and one list per section
    charts/               the Charts and Stock gallery and the demo page
    map-demos/            the Maps overview, the map browser and the examples
    dashboards/           the 33 dashboards and their shared kit
    builder/              the Theme Editor
    comparisons/          the Comparisons pages' parts
    data-sources/         the Data sources tiles, their pages' card and the demos
    integrations/         the Integrations demos and the parts of their pages
    showcase/             the page and tile shared by dashboards and map examples
    solutions/            the Solutions gallery
    *.tsx                 small building blocks shared by several sections, such as Link and Icon
  lib/                    plain TypeScript with no markup, such as the catalog and the routes
  styles/global.css       Tailwind, theme colours and global CSS
tests/                    Playwright specs, and Vitest unit tests in tests/unit
docs/                     this spec, the plan's record and the health check
```

**Homes reserved for later.** Nothing below exists yet. Each has an obvious place, so it never needs a new structure:

| Later | Address | Where it goes |
| --- | --- | --- |
| Forms, such as contact and trial | `/contact`, `/trial` | `src/pages/contact.astro` and `src/pages/trial.astro`, with fields in `src/components/forms/`. A static site can't receive a form, so a form service or an Astro adapter comes first (ask first) |
| More landing pages | `/solutions/<industry>` | `src/pages/solutions/<industry>.astro` |
| Blog | `/blog` | Stays on WordPress. The site only links to it |

## How pages are built

**Static first.** Every page is HTML written at build time. A React component without a `client:*` directive renders to HTML with no JavaScript. Only parts with state or events are islands.

| Directive | Use it for | Examples |
| --- | --- | --- |
| `client:load` | Anything a reader can use in the first second | Header, gallery search |
| `client:idle` or `client:visible` | Parts that only help later, or sit below the fold | Hover prefetch on tiles, a copy button far down the page |
| `client:only="react"` with a `slot="fallback"` | Parts that can't render at build time | The Theme Editor |

**Charts never run at build time.** FusionCharts reads `document` when imported. It is only ever loaded with `import()` inside `src/lib/fusion.ts`, in the browser: when an island mounts, or as a chart page opens, from `ChartsOnPage.astro`. Keep it that way: no static import of `fusioncharts` or `react-fusioncharts` anywhere.

**Hydration must match the HTML.** An island's first render in the browser must match what the build wrote. The build may know things the page doesn't yet, such as a builder family it has loaded. `useHydrated()` in `src/lib/use-hydrated.ts` is false during the build and hydration, and true after. Use it whenever state depends on the browser.

**Islands share modules, not React context.** Each island is its own React root. Module state is shared, as with the theme store in `components/theme.tsx` and the chart loader in `lib/fusion.ts`. One island tells another with a window event, as the header's menu button opens the sidebar with `OPEN_SIDEBAR`.

**Full page loads.** There is no client-side router. Each link loads a page, and Astro prefetches it on hover. Sidebar links prefetch on tap instead. State that once lasted between pages now lives in the address or in `sessionStorage`. The collapsed sidebar and the sidebar's scroll position work this way.

**Sidebars are static HTML.** `nav/Sidebar.astro` frames each section's list, drawn once for the desktop panel and the phone menu, and `nav/sidebar.ts` runs the filter, the collapse and the phone menu. Only the Maps list is an island, and it loads the 2,154 map names when a reader opens a continent or searches.

**Links know the base path.** Addresses in `src/lib/routes.ts` never include `SITE_BASE`. React code links with `<Link href>` from `components/Link.tsx`. Astro files use `withBase()` from `lib/base-path.ts`. Code that sends the reader somewhere calls `goTo()`. Islands get the current page as a `path` prop, already without the base.

## Conventions

- **Addresses come from one place.** Section roots are in `ROUTES` in `src/lib/routes.ts`. Each item's address comes from a helper next to its data, such as `chartHref` in `lib/catalog`. Never write a path such as `"/demos/maps"` in a component.
- **Routes stay thin.** A file in `src/pages` lists its pages with `getStaticPaths` and puts components together. A page template shared by two routes lives with its section, as `components/charts/ChartDemoPage.astro` does for Charts and Stock.
- **Metadata through the layout.** Every page uses `SiteLayout` and passes its `title` and `description`. The layout adds the rest, such as the share image.
- **Keep the React components.** This is a migration, not a rewrite. Turn a component into Astro only when it has no state and its markup lives in one page.
- **Naming.** React components in PascalCase `.tsx` files, one main export each. Pure logic in `src/lib` as camelCase functions. Comments say why, in full sentences.
- **Copy.** Plain English, short sentences, sentence case. Never list three or more items inside one sentence. No "·" separators and no full stops on headings. Taglines of 40 characters or fewer. No real brand names.
- **Code tab snippets.** They carry no comments, and are valid JavaScript and strict TypeScript at once. Leave snippet generation alone unless a task needs it.
- **Charts.** Never draw a whole chart in one colour. The current look is the target.

A route file in this style:

```astro
---
import ChartDemoPage from "@/components/charts/ChartDemoPage.astro";
import { groupsIn } from "@/lib/catalog";

export function getStaticPaths() {
  return groupsIn("charts").flatMap((group) => group.items.map((chart) => ({ params: { slug: chart.slug } })));
}

const { slug } = Astro.params;
---

<ChartDemoPage slug={slug} />
```

## Boundaries

| Always | Ask first | Never |
| --- | --- | --- |
| Work only in the files your task owns | Adding a dependency | Commit or push without being asked |
| Run the static checks and unit tests before you report | Changing a shared file, such as the layout or a config | Deploy, or change a host's settings |
| Check each changed page in light and dark, on desktop and phone | Changing an address or adding a page | Import FusionCharts statically, or run chart code at build time |
| Use `ROUTES` and the href helpers for every link | Adding server code, such as an adapter or a form backend | Bring back Next.js APIs or removed Astro APIs |
| Keep one pattern for one job | Changing snippet generation | Leave TODOs or dead code behind |

## Testing

| Level | Tool | Where | What it proves |
| --- | --- | --- | --- |
| Static | `astro check`, ESLint, knip | whole repo | Types, rules, no dead code |
| Unit | Vitest | `tests/unit/*.test.ts` | Pure logic, such as addresses and redirects |
| Browser | Playwright | `tests/*.spec.ts` | Pages draw and work, with no console errors, on desktop Chrome and a Pixel 7 |
| Parity | Screenshots, during the move only | a worker's scratch folder | Each page looked like the Next.js original in both themes, at 1440 px and 390 px |

Unit tests import from `src/lib` freely. Code that reads `import.meta.env`, such as `lib/base-path.ts`, stays out of anything a Playwright spec imports, because Playwright's runner lacks it.

## Success criteria

All eight were met when phase 1 finished. Keep them true.

1. Every static check and unit test passes with no errors. See the commands above.
2. `pnpm build` writes a fully static `dist/` with no server code. Every page in the address table exists.
3. `pnpm test:e2e` passes on the chromium and mobile projects against `astro preview`.
4. Every page loads with no console errors and no hydration warnings, in light and dark.
5. Each page matches the Next.js original at 1440 px and 390 px. Only the addresses and the new home page differ.
6. Every old address in `src/lib/redirects.ts` lands on its new page, query and fragment kept.
7. A build with `SITE_BASE=/fusion` works under that sub-path, redirects included.
8. No Next.js code or config is left, `src/app/` included.

## Decisions

| Decision | Why |
| --- | --- |
| Static pages with React islands, no client router | Pages are content plus a few live parts. A full page load also clears each dashboard's timers, which a client router would leave running. Prefetch on hover keeps moves between pages quick |
| Static sidebars | Each section's list is plain HTML; only Maps hydrates, and its catalog loads on demand |
| Collapse and list position kept in `sessionStorage` | They lasted between pages in the single-page app. An attribute set in `<head>` before paint avoids a flash |
| A `Link` component and `withBase()` | `SITE_BASE` can move the whole site under a sub-path with no code change |
| Redirect pages written from a list, not Astro's `redirects` config | Astro's static redirects drop the query and the fragment, which carry map names and Theme Editor share links |
| `build.format: "file"` and no trailing slash | Keeps the old address shape and avoids a redirect hop on GitHub Pages |
| Share pictures: one per section in `public/og/`, one per Charts and Stock demo drawn at build time | A link to a demo previews that demo. Astro's own image service draws the PNGs with sharp, which Astro installs, so no dependency is added. `src/lib/discovery/share-images.ts` says which page gets which |
| Security headers in `public/_headers` | Netlify and Cloudflare Pages read it. GitHub Pages can't set headers, so the page also sets its referrer policy in a meta tag |
| `useHydrated()` instead of a global "hydrated" flag | Islands hydrate one by one, so only each island can know when it is hydrated |
| No `"type": "module"` in `package.json` | Playwright then loads specs as CommonJS, and specs keep importing `src/lib` with its JSON files |

## Deferred

| Item | Why it waits |
| --- | --- |
| New kinds of page, such as forms | A later phase. Their homes are reserved above |
| `/demos` and `/tools` index pages | Not in phase 1. Both addresses return the 404 page for now |
| Real 301 redirects and a full Content-Security-Policy | Done on Netlify, after phase 1 |
| Error reporting and Core Web Vitals | Needs a chosen service |

## Open questions

None of these blocked phase 1. Each needs the team's call.

1. At which domain or sub-path does the site go live? Netlify serves it today. [`../runbook.md`](../runbook.md) describes the decision.
2. Should `/blog` on the new domain proxy to WordPress, or link out?
3. Should `/demos` and `/tools` get index pages, or redirect to their first section?
