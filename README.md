# FusionCharts website

The whole of fusioncharts.com, built with Astro: the website, the docs, the demos and the tools that run in the browser. The blog stays on WordPress, and this site only links to it.

These documents explain the site in depth. Read them before a larger change:

- [`docs/astro/SPEC.md`](docs/astro/SPEC.md) describes the site and the rules it follows.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) is how the team works, from setup to pull requests.
- [`docs/runbook.md`](docs/runbook.md) covers releases and rollbacks, and the settings that live outside the code.
- [`docs/data-refresh.md`](docs/data-refresh.md) lists every data script, and how to refresh what it writes.
- [`docs/legal-review.md`](docs/legal-review.md) records each data source's terms, and the decisions the owner still has to make.
- [`docs/roadmap.md`](docs/roadmap.md) lists what could come next.

Coding agents also read [`AGENTS.md`](AGENTS.md).

| Part | Choice | Version |
| --- | --- | --- |
| Framework | Astro, fully static output | 7.5 |
| Interactive parts | React islands | 19.3 |
| Styles | Tailwind CSS, with the theme in `src/styles/global.css` | 4.3 |
| Language | TypeScript, strict | 5.9 |
| Charts | `fusioncharts` and `react-fusioncharts` | 4.3.0 and 4.2.0 |
| Tests | Vitest for logic, Playwright for pages | 5.1 and 1.66 |

## What is on the site

Pages are grouped by purpose. The docs sit under `/docs`, demos under `/demos` and tools under `/tools`. The website's own pages sit at the top level. One header leads to all of them, from the short menu in `src/lib/menu.ts`, and the footer repeats it.

| Section | Address | What it is |
| --- | --- | --- |
| Story | `/story` | A scroll story of humanity told in live charts, from the young Earth to the Pale Blue Dot. On a phone each line of words comes in with the scroll, at the foot of the screen. Its design contract is [`docs/showcase/STORY.md`](docs/showcase/STORY.md) |
| Website | `/`, `/products`, `/ai`, `/enterprise`, `/customers`, `/pricing` and the pages under them | What FusionCharts is, for the people who choose it. Always light, with one moving glass shape at a time. [`docs/website-claims.md`](docs/website-claims.md) lists the source of every claim |
| AI Builder | `/ai/builder` | Turns a request or pasted data into a chart with its code. It runs in the browser without a language model |
| Docs | `/docs` and `/docs/<section>/<page>` | Guides with live examples a reader can edit, for FusionCharts and every other product, and the full API reference. A bar over the docs switches between products, tabs and frameworks. [`docs/writing-docs.md`](docs/writing-docs.md) is how to write a page |
| Resources | `/resources`, `/data-stories` | Chart guides, white papers and data stories |
| Charts | `/demos/charts` and `/demos/charts/<slug>` | 215 demos covering every chart type in the `fusioncharts` package. The last section, Custom, holds 34 charts that FusionCharts has no type for. Each is drawn with annotations or built from another type, and labelled as a custom example |
| Stock | `/demos/stock` and `/demos/stock/<slug>` | 63 stock and market demos. Their indicators are worked out in code, with the signals marked |
| Maps | `/demos/maps` | The way into every map, then tiles for the advanced examples |
| Map browser | `/demos/maps/browse?map=<alias>` | All 2,154 FusionCharts maps by continent, each with a short wiki. The address follows the map you pick |
| Map examples | `/demos/maps/examples/<slug>` | 17 advanced examples. Fifteen are live screens with the map first. Two are map chart types in the same card as the Charts demos |
| Dashboards | `/demos/dashboards` and `/demos/dashboards/<slug>` | 33 complete screens that run live, listed by category. Many replay real open data and name their sources. The rest are simulated |
| Theme Editor | `/tools/theme-editor` | Build a chart theme and export it as code. Its accessible palettes are checked for contrast, and a share link keeps the state |
| Solutions | `/solutions` | Twelve industries and how they use charts, with links to fitting dashboards |
| Comparisons | `/comparisons` and `/comparisons/<library>` | FusionCharts beside other popular charting libraries, fact by fact. Every fact cites the pages that confirm it. The Dynamic Comparison, at `/comparisons/dynamic`, sets the libraries a reader picks side by side |
| Data sources | `/data-sources` and `/data-sources/<slug>` | Create charts from data, whatever the source. Each of the 21 data sources has a live page, where a reader tries it on sample data and takes its code |
| Integrations | `/integrations` and `/integrations/<tool>` | FusionCharts with the tools teams already use, from frameworks to databases. Every one runs live on its page. Those with a server answer from a saved run of it |

Every old address of the Next.js site still works. `src/lib/redirects.ts` lists them. On Netlify each one answers with a real 301, from the `_redirects` file the build writes. Netlify passes the query on, and the browser keeps the `#fragment`, so map names and Theme Editor share links survive. For other hosts, `src/pages/[...legacy].astro` also writes a small page at each old address that sends the reader on the same way. SPEC.md has the full table of old and new addresses.

The addresses of the old fusioncharts.com are in `src/lib/redirects/`, one list for each kind of page. They answer only on Netlify, where that domain will point, so they have no pages of their own. Every page of the old docs, under `/dev`, leads to the new page that covers it: `old-docs.ts` has that list.

Whether search engines and AI crawlers may read the site is decided at build time. `SITE_INDEXING=on` asks for it, and `netlify.toml` sets it for production builds only. It takes effect only when `SITE_URL` is an https address on the site's own domain, never a Netlify address. So until the domain is set, the live site stays closed and the build log warns. Deploy previews and branch deploys are never indexable. Closed, robots.txt turns every crawler away and every page carries a `noindex` tag. On Netlify every address then sends an `X-Robots-Tag` header too, so files with no tag of their own stay out as well. Open, robots.txt allows every crawler and names the AI crawlers. It also lists the sitemap. Either way the site describes itself to agents:

| Address | What it is |
| --- | --- |
| `/llms.txt` | The llmstxt.org guide for language models: every page, linked by its Markdown twin, with a note each |
| `/llms-full.txt` | The key pages' Markdown in one file, without code and long tables |
| `/sitemap.xml` | Every HTML page. It carries no dates, since a build date would say every page had changed |
| `/robots.txt` | Open or closed, by `SITE_INDEXING` |
| `<page>.md` | The Markdown twin of a page, such as `/docs/getting-started/quick-start.md`. The home page's is `/index.md` |

Each page's head has its canonical address, a link to its Markdown twin, Open Graph and Twitter tags, and schema.org JSON-LD. Demos describe their code as `SoftwareSourceCode`, and real data as a `Dataset` with its sources. The generators live in `src/lib/discovery/`, and `tests/discovery.spec.ts` checks them on a running site.

## Quick start

You need Node 24 or newer, and pnpm 10. `.nvmrc` names the Node version.

```bash
pnpm install
pnpm dev
```

Open http://127.0.0.1:4321.

| Script | What it does |
| --- | --- |
| `pnpm dev` | Development server on 127.0.0.1:4321 |
| `pnpm build` | Static build into `dist/` |
| `pnpm preview` | Serves `dist/` on 127.0.0.1:4322 |
| `pnpm typecheck` | `astro check`, which checks the types in every source file |
| `pnpm lint` | ESLint, with React and Astro rules |
| `pnpm knip` | Finds unused code and dependencies |
| `pnpm test:unit` | Vitest unit tests of pure logic, in about ten seconds. `pnpm test:unit:watch` reruns them as you work |
| `pnpm test:e2e` | Builds the site and runs the Playwright suite on `astro preview`. See [`tests/README.md`](tests/README.md) |
| `pnpm gen:<name>` | Rewrites a generated data file from its sources. [`docs/data-refresh.md`](docs/data-refresh.md) lists all 26 scripts |

GitHub Actions (`.github/workflows/ci.yml`) checks every pull request, and every push to `develop` and `main`. It runs two jobs. The first runs the fast checks, in this order:

1. `node scripts/third-party-notices.mjs --check`
2. `pnpm audit --prod --audit-level=critical`
3. `pnpm typecheck`
4. `pnpm lint`
5. `pnpm knip`
6. `pnpm test:unit`
7. `pnpm build`

Once they pass, the second job runs `pnpm test:e2e` on desktop Chrome and a Pixel 7, against the same build. Run the same checks before you push.

## Project structure

```text
astro.config.ts           static output, React and Tailwind; SITE_URL and SITE_BASE place the build
public/                   files served as they are, such as _headers and the share image
  data/sources/           the sample files the data source pages read
netlify/edge-functions/   three functions that run only on Netlify: the Markdown twins' content type, the free
                          trial's sign-ups and the sample feed one data source page polls
src/
  pages/                  one file per address; the folder path is the URL
    index.astro           /  (the home page)
    story.astro           the scroll story
    products/, ai/ …      the website's pages, one thin file each
    docs/                 the docs: one route for the guides, one for each section and one for the API
    demos/                one folder per demo section
    tools/                theme-editor.astro
    solutions/            the Solutions gallery
    comparisons/          the overview, the Dynamic Comparison and one page per library
    data-sources/         the overview, one page per data source, and feed.txt, the sample feed
    integrations/         the overview and one page per integration
    404.astro             the "off the chart" page
    [...legacy].astro     one redirect page per address this site used to have
    thumbs/               gallery tile pictures, one SVG per demo and theme, drawn at build time
    *.txt.ts, *.xml.ts    llms.txt, llms-full.txt, robots.txt and sitemap.xml, written at build time
  content/docs/           the docs' text, one Markdown file per page
  layouts/
    SiteLayout.astro      the page shell, its metadata and the theme script
  components/
    site/                 the shell around every page, such as the header
    docs/                 the bar over the docs, their pages, and the card of a live example
    nav/                  the sidebars: the static frame in Sidebar.astro and a list per section. The demos share one, in DemoNav.astro
    charts/               the Charts and Stock gallery, the demo page and the chart card with its tabs
    map-demos/            the Maps overview, the map browser and the 17 map examples; each example keeps its
                          simulation and chart configs in files beside its UI, and registry.tsx loads one at a time
    dashboards/           the 33 dashboards, split the same way; registry.tsx loads one chunk per dashboard
      kit/                the engine that dashboards and map examples share, such as the clock
      art/                tile art, still until hovered
    showcase/             the page layout, tile and lazy registry shared by dashboards and map examples
    builder/              the Theme Editor
    solutions/            the Solutions tiles
    comparisons/          the parts of the Comparisons pages, such as the side-by-side table
    data-sources/         the Data sources tiles, their pages' card, and the demos in demos/
    integrations/         the Integrations demos, the parts of their pages, and the files only readers use
    website/              the website's pages: their parts, their glass shapes and the AI Builder
    ui/                   the shadcn/ui components the integrations use, in the site's own colors
    *.tsx                 small parts shared by several sections, such as Link and Icon
  lib/                    plain TypeScript with no markup
    routes.ts             the address of every section, in one place
    menu.ts               the header's menu and the footer's columns
    docs/                 the docs' table of contents, their Markdown blocks, the code each framework gets,
                          and the reference data of every setting and method
    discovery/            what crawlers and agents read: robots.txt, the sitemap, llms.txt and each page's JSON-LD
    edge/                 the logic of the Netlify edge functions, plain TypeScript that Vitest tests
    redirects.ts          every old address and its new page
    base-path.ts          adds SITE_BASE to links
    catalog/              demo metadata (groups/) and page copy (content/)
    builders/             turns a demo into a FusionCharts config and a data table
    builder/              the Theme Editor's logic, such as its palettes and share links
    fusion.ts             loads and registers FusionCharts modules and maps, in the browser only
    chart-export.ts       code snippets and install steps for every framework
    dashboards.ts         the dashboard catalog
    map-demos.ts          the map example catalog
    map-tree.ts           the 2,154 maps as a tree, and map search
    website/              the words of the website's pages
    ask/                  how the AI Builder reads a request and answers it
    comparisons/          the Comparisons section: one file per library in libraries/, with its facts and sources
    data-sources/         the Data sources catalog: groups.ts has the tiles, and pages.ts the pages' words.
                          Their code is in sources.ts and their data in samples.ts
    integrations/         the Integrations catalog, and the code its pages show
  styles/global.css       Tailwind, the theme colours and global CSS
scripts/                  data generators, tools for writing docs in docs/, and third-party-notices.mjs, which writes THIRD-PARTY-NOTICES.md
starters/                 the example projects behind most integrations, each with its own dependencies
tests/                    Playwright specs, and Vitest unit tests in tests/unit
docs/                     the spec, the runbook and the research behind the demos
```

## How pages are built

The site is static first. Every page is HTML written at build time, and only the parts with state or events run React in the browser. SPEC.md describes each rule in full. In short:

- **Islands.** A React component with no `client:*` directive renders to HTML and ships no JavaScript. `client:load` is for what a reader uses at once, such as the header. `client:idle` and `client:visible` are for what helps later. `client:only="react"` is for parts the build can't render, such as the Theme Editor.
- **Charts never run at build time.** FusionCharts reads `document` when imported. It is only ever loaded with `import()` inside `src/lib/fusion.ts`, in the browser: when an island mounts, or as a chart page opens, from `ChartsOnPage.astro`.
- **Hydration matches the HTML.** State that depends on the browser waits behind `useHydrated()` from `src/lib/use-hydrated.ts`.
- **Full page loads.** There is no client-side router. Each link loads a page, and Astro prefetches it on hover. Sidebar links prefetch on tap instead. State that lasts between pages lives in the address or in `sessionStorage`, such as the collapsed sidebar.
- **Addresses come from one place.** Section roots are in `ROUTES` in `src/lib/routes.ts`, and each item's address comes from a helper next to its data, such as `chartHref`. React links use `<Link href>`, and Astro files use `withBase()`, so the site works under a sub-path.
- **The keyboard.** A surface that opens over the page holds keyboard focus until it closes, with the helpers in `src/lib/modal.ts`. A chart card in fullscreen does, and so do the shortcuts sheet and the Theme Editor's code drawer. Single-key shortcuts, such as `t` for the theme, can be switched off in the shortcuts sheet. The choice is kept in localStorage, as `fc-single-keys`.
- **Metadata through the layout.** Every page uses `SiteLayout` with its own `title` and `description`.

## Adding a demo

Each demo is an entry in `src/lib/catalog/groups/<group>.ts`, with its FusionCharts type and its tags. Its page copy, "What is a …?" and "Where it works best", lives under the same slug in `src/lib/catalog/content/<group>.ts`. The question itself is made from the title in `src/lib/catalog/question.ts`.

1. Add the entry, with `packs` set to the module that registers the type. See the FusionCharts notes below.
2. Add its copy to the matching content file.
3. If no builder handles the type yet, add one to the matching file in `src/lib/builders/` and register it in that file's export.
4. Give it a glyph in `src/components/MiniGlyph.tsx` if none of the existing kinds fits.
5. Run the tests. The suite renders every catalog entry, so the new demo is covered automatically.

You don't add a page. `src/pages/demos/charts/[slug].astro` and its Stock twin list every demo in their category. A section with `category: "stock"` appears on the Stock page instead of Charts. The gallery tile picture is drawn at build time from the demo's own data.

Optional fields shape a demo further:

- `related` lists the slugs under Related charts, and `icon` picks another type's sidebar glyph.
- `family` names the builder module that loads with the page, for demos with large data or extra packages.
- `custom` marks a chart that FusionCharts has no type for. It adds the Custom label to the tile and the title.
- `builtFrom` names the type a custom demo is built from, and ends its About text.
- `tall` and `aspect` make a taller chart box, and `phoneAspect` sets its shape on phones.
- `ratio` keeps a drawing's proportions, and `minWidth` lets a wide chart scroll sideways on narrow screens.

### How a demo works

A builder in `src/lib/builders/` turns the entry into a FusionCharts `dataSource` and the table under "Data summary". Builders are found by FusionCharts type, or by `variant` for demos that reuse a type with other data. Sample data comes from `datasets(seed)` in `src/lib/data.ts`. Every page shows seed `0`, the canonical data. Other seeds jitter each dataset in a fixed way, which the tests use to check that no demo's data is fixed.

The map chart examples in `src/lib/catalog/map-charts.ts` use the same builders and chart card. They open from the Maps section at `/demos/maps/examples/<slug>`, and stay out of the Charts gallery.

Gallery charts use the nova themes of FusionCharts 4.3, `nova-light` and `nova-dark`. `gallerySkin()` in `src/lib/skins.ts` only fits a chart into its card, and the theme draws the rest. Builders that colour a series or a status themselves read the theme's tokens from the build context, so both modes keep the theme's colours. Dashboards and map examples keep the site skin, `chartSkin()`, which their designs build on.

Some charts need preparation that the reader should see, such as grouping values into ranges. Their builder returns `code` steps, and the Code tab shows that step in place of the finished numbers. `tests/unit/code-tab.test.ts` runs that code and checks it gives the chart's own data.

A builder can return more than a config:

- `packages`: npm packages the demo's code imports, such as `d3-geo` for the globes. The Install tab lists them, and the snippets import or load them.
- `live`: behaviour that runs once the chart has drawn, such as dragging a globe, with controls from `LiveControls`.
- `grid`: several small charts in one card, such as Mini Chart Grid.
- `alt`: a text description for screen readers, for drawings whose shapes carry no data.

Custom drawings in `src/lib/builders/drawing.ts` are annotation shapes on a hidden scatter chart. They are laid out on a 740 by 460 drawing that scales with the card.

## Adding a dashboard

1. Add an entry to `src/lib/dashboards.ts`. Fill in every field, `packs` included.
2. Create `src/components/dashboards/<Name>.tsx` with a default export, and add it to `LOADERS` in `registry.tsx`.
3. Add tile art in `src/components/dashboards/art/`, and a case in `DashboardArt.tsx`.
4. Run the tests. `tests/dashboards.spec.ts` renders every catalog entry.

You don't add a page. `src/pages/demos/dashboards/[slug].astro` lists every dashboard, and the gallery and sidebar read the same catalog.

### How a dashboard works

Each dashboard is a React island. Its simulation lives in `X.sim.ts` and its chart configs in `X.charts.ts`, both pure, beside the UI. They all run on the shared engine in `kit/`:

- **One clock.** `useSimulation` and `useTick` subscribe to one scheduler in `kit/clock.ts`. It wakes once for every subscriber that is due, so React batches all panel updates into one render. It stops while the tab is hidden.
- **Pause off screen.** `LiveProvider` wraps every dashboard. Its simulations stop when the dashboard is scrolled out of view.
- **Charts update in place.** `LiveChart` renders a chart once and hands back the instance. Ticks push data with `feedData` or `setJSONData`, so React never compares a large `dataSource`. `TimeSeriesChart` does the same for FusionTime.
- **Code on demand.** Each dashboard is its own chunk. `registry.tsx` loads only the one on screen, and prefetches it with its chart modules when a reader points at its tile.
- **A fresh start per page.** Each link loads a full page, so leaving a dashboard stops all its timers.
- **Tiles.** Tile art stays still until a reader hovers or focuses the tile, then loops slowly. It is pure CSS, some of it in CSS modules beside the art.

Dashboards are laid out for the site's content width of about 1,200 px. Small panels sit two or three to a row. Only wide content spans the full width, such as time series and maps.

## Adding a map example

1. Add an entry to `src/lib/map-demos.ts`, with its copy and `packs`.
2. Create `src/components/map-demos/<Name>.tsx` with a default export, and add it to `registry.tsx`.
3. Add tile art in `src/components/map-demos/art/`, and a case in `MapDemoArt.tsx`. Draw it with the parts in `art/kit.tsx`, so it matches the other tiles.
4. Run the tests. `tests/map-demos.spec.ts` renders every entry.

The tiles draw real outlines from `art/geo.ts`, which `scripts/map-tile-geo.mjs` writes from world-atlas and the FusionCharts usa map. To add a place or a region, change the script and run `pnpm gen:map-tiles`. Tiles never load TopoJSON in the browser.

You don't add a page. The Maps pages and sidebar read the same catalog, so the new example shows up by itself.

### How a map example works

Map examples follow the dashboard pattern and use the same kit. Each opens with the map at full width, with its key figures and linked charts below.

- **Maps stay mounted.** A map is drawn once, then fed new frames with `setJSONData`. A drill-down mounts the child map in the same box and keeps the parent hidden, so going back is instant.
- **Redraw budget.** A full map redraw repaints every shape. `usePusher` in `kit/maps.ts` sends one frame at a time and keeps only the newest waiting one. It waits at least 800 ms between redraws. The reader's own clicks skip the wait. Faster movement, such as aircraft, is drawn with annotations or an SVG layer over the map.
- **Latitude and longitude.** FusionMaps has no projection API, so each example fits one to its map. `scaleOf` reads the map's scale after each draw, and annotations are placed in chart pixels with it.

## Adding a data source

The Data sources catalog is `src/lib/data-sources/`. The overview, the sidebar, the command menu and the Markdown twins all read from it. The 21 tiles are in `groups.ts`, and each opens a page at `/data-sources/<slug>`.

- **The route is a claim.** `built-in` and `add-on` say FusionCharts does the work, so their link must be a FusionCharts page that proves it. `browser` is the reader's own code, and only for a source that needs no secret on the page.
- **Copy.** At most 80 characters, no full stop, no version numbers and never three items in one sentence. `tests/unit/data-sources.test.ts` holds these rules.
- **The page.** Its words are in `pages.ts` and its code in `sources.ts`. Its demo is mounted in `src/components/data-sources/DataSourceDemo.astro`. Its samples are files under `public/data/sources/`: the pages fetch nothing from another site.

[`CONTRIBUTING.md`](CONTRIBUTING.md#adding-a-data-source) has the steps.

## Adding an integration

An integration shows FusionCharts with one tool. The catalog is `src/lib/integrations/`. The page, its sidebar list and its Markdown twin all read from it. A page has the same card as a chart's, with Preview, Code and Install tabs. The text below it, on what each side brings, is in `about.ts`.

- **A live integration** runs on its page. Put its files in `src/components/integrations/demos/<slug>/`, mount it in `src/components/integrations/IntegrationDemo.astro` and give it an action in `tests/integrations.spec.ts`. If it draws more than the common charts, name its FusionCharts packs in the catalog, so the page loads them early.
- **An example project** is for a tool that needs an app of its own. Put it in `starters/<slug>/`, say in `scripts/lib/integration-demos.mjs` how it is built, and run `pnpm gen:integration-demos <slug>`. pnpm, ESLint and Knip leave the starters alone.
- **How a project runs on its page.** The script builds it into `public/integrations/live/<slug>/`, and the page shows that in a frame. All the demos share one copy of FusionCharts. For a project with a server, the script runs that server and saves its answers. A project in another language needs that language's tools, which the top of `scripts/integration-demos.mjs` names. Run `pnpm gen:integration-demos` after you change a project, since a unit test fails while its demo is older than its files.
- **The code on a page is the code that runs.** A page reads its files when the site is built, so there is no second copy to keep up to date. `tests/unit/integrations.test.ts` checks that the example projects still share the same chart files.
- **The chart.** Demos draw with `demos/chart/Chart.tsx`, which uses the site's own loader. Readers get the version in `starters/vite/src/chart/Chart.tsx`, with the same props.

## Adding a comparison

Each library in the Comparisons section is one file, `src/lib/comparisons/libraries/<slug>.ts`, with a fact and its sources for every row. Add the slug to `COMPARISON_ORDER` in `src/lib/comparisons/paths.ts`. Every page of the section reads from those files, Markdown twins included. So does the Dynamic Comparison, at `/comparisons/dynamic`, where a reader picks the libraries to set side by side. `pnpm gen:comparison-stats` fills in each library's counted rows, such as its GitHub stars. [`CONTRIBUTING.md`](CONTRIBUTING.md#adding-a-comparison) has the steps and the rules for sources.

## Where later work goes

Each addition has an obvious home, so none needs a new structure.

| Later | Address | Where it goes |
| --- | --- | --- |
| Forms, such as contact and trial | `/contact`, `/trial` | Fields go in `src/components/forms/`. Today the contact page gives addresses, and the trial button opens the current download page. A static site can't receive a form, so a form service or an Astro adapter comes first |
| More landing pages | `/solutions/<industry>` | `src/pages/solutions/<industry>.astro` |
| Blog | `/blog` | Stays on WordPress. The site only links to it |

## Deployment

Netlify builds the `develop` branch. `netlify.toml` runs `pnpm typecheck && pnpm lint && pnpm test && pnpm build`, so a failing check stops the deploy, and publishes `dist/`. The site stays a plain static build, so any other static host works too, GitHub Pages included. The `deploy-netlify` skill in `.claude/skills/` describes how a release goes out.

`pnpm build` writes plain files to `dist/`, with no server code. These environment variables shape the build. Set them at build time:

| Variable | Example | Default |
| --- | --- | --- |
| `SITE_URL` | `https://www.example.com` | Netlify's `URL` during a Netlify build, otherwise `http://127.0.0.1:4321` |
| `SITE_BASE` | `/fusion`, for a GitHub Pages project site | `/` |
| `SITE_INDEXING` | `on`, to let search engines and AI crawlers in | Off: robots.txt says `Disallow: /` and pages say `noindex`. It takes effect only on a production build whose `SITE_URL` is a public https origin on the site's own domain, never a Netlify address |
| `PUBLIC_FUSIONCHARTS_LICENSE` | The FusionCharts licence key | None: charts carry the FusionCharts trial mark |

[`docs/runbook.md`](docs/runbook.md) says where each one is set and how to roll a release back. It also lists the settings that live only in the Netlify UI.

A few things to know about hosting:

- **No trailing slashes.** The build writes `/demos/charts` to `dist/demos/charts.html`. The host must serve `/x` from `x.html`. Most static hosts do this out of the box, GitHub Pages included. On nginx, add `try_files $uri $uri.html =404`.
- **Redirects.** On Netlify every old address answers with a forced 301, from the `dist/_redirects` file the build writes from `src/lib/redirects.ts`. Most other static hosts can't answer with a real redirect, so each address this site used to have is also a small page that moves the reader on.
- **Security headers.** `public/_headers` sets them on hosts that read the file, such as Netlify and Cloudflare Pages. The file also gives fingerprinted files under `/_astro/` a year's caching. GitHub Pages can't set headers, so the page also sets its referrer policy in a meta tag. The header logo is self-hosted, at `public/brand/fusion-logo.svg`.
- **Content security policy.** A page may fetch only from the site itself. Scripts may come only from the site and from the `/fusioncharts/` folder of the FusionCharts CDN, where map files live. `tests/csp.spec.ts` opens one page of each kind under the build's own headers and fails when anything is blocked, so a page that needs another origin fails there.
- **Inline scripts by hash.** The build replaces `'unsafe-inline'` in `script-src` with a SHA-256 hash of each inline script it wrote, so a script added any other way, a snippet injected from the Netlify UI included, never runs. When the swap can't be made, a production build on Netlify stops, and the live site keeps its policy. Other builds only warn.
- **A sub-path.** With `SITE_BASE=/fusion`, the whole site works under `/fusion`, redirects included. The test suite runs the same way: see `tests/README.md`.
- **FusionCharts licence.** Charts show the FusionCharts trial watermark until `PUBLIC_FUSIONCHARTS_LICENSE` holds a licence key at build time. Set it in Netlify's environment variables, never in the repository.
- **Public site.** The site has no password of its own. To keep a test copy private, turn on Netlify's password protection in the site's settings. Search engines come in only when the indexing rule in the runbook holds.
- **Markdown twins.** `netlify/edge-functions/markdown.ts` serves each `.md` twin as `text/markdown; charset=utf-8`, with a canonical link to its page. `_headers` can't do this, since a `/*.md` rule may match every path there. The same function answers a request whose `Accept` header asks for `text/markdown` by name with the page's twin, and passes every other request through. Its logic and tests are in `src/lib/edge/markdown.ts` and `tests/unit/edge.test.ts`.
- **The free trial's sign-ups.** `netlify/edge-functions/trial.ts` takes the form of `/free-trial`, checks it and passes it on to the address in `TRIAL_FORM_URL`. It keeps nothing. Without that address, the page asks each visitor to confirm their details on the sign-up form of fusioncharts.com.
- **The sample feed.** Another edge function, `netlify/edge-functions/sample-feed.ts`, answers `/data-sources/feed.txt` for the data source page "Polling an address". Each answer is a sample reading worked out from the clock, and the function takes no input. The static build holds one frozen reading at that address, so on another host the page's chart draws a flat line.

## FusionCharts notes

- **Modules.** Chart types live in separate render modules, listed as `Pack` in `src/lib/catalog/types.ts`. `src/lib/fusion.ts` loads and registers only the modules a page needs. The `fusioncharts` npm modules are factories, so outside React they are registered by calling them with the core, for example `Charts(FusionCharts)`. That is what `react-fusioncharts`' `fcRoot` does internally.
- **Excel export.** FusionCharts fetches its Excel export module by itself for any chart that names `exportEnabled`, even as "0", from a path relative to the page, which fails. `src/lib/fusion.ts` leaves out an `exportEnabled` that is off as data passes through `setChartData`, and loads Excel export before a chart whose export menu is on. Themes load the first time a chart names one.
- **Sizing.** Charts render at `height="100%"` inside a `.fc-canvas` wrapper, styled in `src/styles/global.css`. Without the wrapper FusionCharts resolves the height against the wrong element, and draws a chart far taller than its box. The same rules clear the white backdrop FusionCharts paints before the chart's own background.
- **Theme switching.** Charts remount when the site theme changes, because updating background colours in place can leave the old canvas colour behind.
- **Hidden tabs.** A chart is mounted only while its Preview tab is visible. FusionCharts lays out against its container, so a chart updated inside a hidden panel ends up with zero width.
- **Maps.** The `world` and `usa` definitions ship in the `fusioncharts` package and are bundled. Every other map loads at runtime from the version-pinned FusionCharts CDN, set in `src/lib/cdn.ts`. Code snippets for those maps import them from the `fusionmaps` npm package instead.
- **Real-time charts.** Values stream in through `chart.feedData()` from `src/lib/realtime.ts`, and the snippets show the same loop.
- **Types.** `react-fusioncharts` ships no type declarations, so `src/react-fusioncharts.d.ts` covers it.
- **React snippets.** They import the modular ES entry points, for example `fusioncharts/core`. For a world map that is about 16% less JavaScript than the bundled files. Snippets for the other frameworks keep the bundled files their own docs use. The default-import guard follows FusionCharts' docs, and avoids `fcRoot is not a function` under Vite. FusionCharts reads `document` when imported, so wherever React code is shown, a short note tells Next.js users to load the chart with `ssr: false`.
- **Map cleanup.** `react-fusioncharts` skips disposing any chart whose type contains "map" the first time it unmounts, treemaps included. `FusionRender` disposes those itself, so switching maps leaves no detached charts redrawing in the background.
- **Strict Mode.** `react-fusioncharts` is not built for React Strict Mode's double mount. Astro's React integration doesn't use Strict Mode, so islands mount once in development too. Keep it that way.
- **Real-time crosslines.** FusionCharts 4.3.0 draws the crossline on real-time charts only when a chart opts in. The Live Ops Center and Reactor Control Room dashboards draw their own hover line over the chart.
- **Warm-up.** The gallery loads the FusionCharts core when the browser is idle. It loads a demo's own modules and map when its tile is hovered or focused, so the chart is ready by the time its page opens.
- **Live data.** Push data only after the chart's `renderComplete`, which is `LiveChart`'s `onReady`. `setJSONData` closes an open tooltip, so examples hold redraws while the pointer rests on the chart.
- **First data source.** `react-fusioncharts` re-applies the first `dataSource` whenever its component re-renders. A chart fed through `setJSONData` must not re-render with new props, so wrappers memoise it.
- **Small charts.** A chart under about 40 px tall logs watermark errors, and the trial watermark covers most of a very small gauge. Small readouts are plain HTML or SVG instead.
- **Gantt.** `setJSONData` on a Gantt never completes, so it is redrawn from scratch with a new key. A percentage width leaks a resize listener, so the catalog measures a pixel width and passes it as a string.
- **Treemap.** Remounting a treemap in place can throw `kdTreePartioning`. Give it a new key instead.
- **Map markers.** `updateMarker` moves shape markers, but not image markers or marker labels. Image markers are drawn at raw map units until their image loads, and are scaled with the map. Connectors are straight lines in a flat `markers.connectors` list.
- **Annotations.** Use `showBelow: "0"` to draw above the map. A group keeps its first translation. Path annotations stroke with `fillColor` and ignore `borderColor`. A path must write `Z M`, never `ZM`.
- **Colour ranges.** A value above the last colour range draws white, so ranges are clamped.
- **Vertical grid lines.** Category charts read `numVDivLines`, a line count. There is no `showVDivLines`. One line between each pair of categories is `categories - 1`.

## Theme Editor accessibility

The Accessible tab offers ten palettes, each tuned for one condition. Every palette is checked in light and dark mode for WCAG 1.4.11 non-text contrast, 3:1 against the chart background. Each is also checked for distinctness under its condition. That check simulates the condition with the Machado 2009 matrices, and needs a CIE76 ΔE of at least 12. The checks live in `src/lib/builder/a11y.ts`, and a palette that passes shows "WCAG ✓" on its card.

Share links, `#s=` in the address, are read by `src/lib/builder/share.ts`. It accepts only known settings with sane values. It strips `<` and `>` from text, because FusionCharts shows labels in HTML tooltips.

## Licence

The site's own code and content are proprietary: see [`LICENSE`](LICENSE). [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) lists the software the site sends to the browser, with each licence. `node scripts/third-party-notices.mjs` rewrites it after a dependency changes.
