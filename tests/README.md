# Tests

There are two layers. Unit tests check pure logic in Node with Vitest, in under a second. Browser tests run with Playwright against the built site.

## Unit tests

```bash
pnpm test:unit
pnpm test:unit:watch   # while you work
```

| File | What it covers |
| --- | --- |
| `unit/redirects.test.ts` | The list of old addresses and the Netlify `_redirects` file. Each address has one rule, and each lands on a page of the new site in one step |
| `unit/navigation.test.ts` | Which section and sidebar a page belongs to, and Prev and Next. Every demo has its own slug and one category |
| `unit/maps.test.ts` | The map tree and map search. Map addresses and the seeded sample data |
| `unit/share-link.test.ts` | Theme Editor share links. A good link round-trips, and a bad one is cleaned or refused |
| `unit/realtime-feed.test.ts` | Real-time demo feeds pause when the tab is hidden, the chart is off screen or the reader pauses them, and start paused under reduced motion |
| `unit/editor-theme.test.ts` | Theme Editor settings, and the colour and contrast checks behind them |
| `unit/thumbnails.test.ts` | Gallery tile colours match the site theme in `src/styles/global.css` |
| `unit/markdown.test.ts` | Markdown twins. Every page in the catalogs has one. Each twin has front matter and a single H1, with no HTML |
| `unit/discovery.test.ts` | robots.txt in both `SITE_INDEXING` modes, the sitemap, llms.txt and llms-full.txt, and the JSON-LD of each kind of page against schema.org's types |
| `unit/edge.test.ts` | The Netlify edge function for the Markdown twins: content type, `Accept` negotiation, and forwarding credentials to the twin |
| `unit/edge-csp.test.ts` | The inline-script hashes that replace `'unsafe-inline'` in the content security policy in `_headers` |
| `unit/ai-prompt.test.ts` | The AI prompt tab on demos and maps, and the Theme Editor's prompt |
| `unit/real-data.test.ts` | Every real-data module: its series, sources and copy helpers |
| `unit/dashboard-sources.test.ts` | The dashboards that replay real data, and the sources they name |
| `unit/map-examples.test.ts` | Map example models, such as the route map's journey times, and hover on the newer examples |
| `unit/drawing-caption.test.ts` | Custom drawings keep clear of their caption at every card size |
| `unit/story-numbers.test.ts` | The home page story's scales and figures |
| `unit/comparisons.test.ts` | The Comparisons section: each library's facts and sources, and its pages in the sitemap and the Markdown twins |
| `unit/thumbs-cartesian.test.ts`, `unit/thumb-shapes.test.ts`, `unit/thumbnail-shapes.test.ts` | Gallery tile drawings: axes, number formats and the shapes of special chart types |

Unit tests import from `src/lib` freely, through the `@/` alias in `vitest.config.mts`. New pure logic gets a unit test here first. Keep Playwright for what needs a page, such as rendering and layout.

## Browser tests

```bash
pnpm test:e2e
```

Playwright builds the site, then serves `dist/` with `astro preview` on http://127.0.0.1:4322. If a server already answers on that port, Playwright reuses it and builds nothing. Set `PORT` to test another server, such as the dev server:

```bash
PORT=4321 pnpm test:e2e tests/site.spec.ts --project=chromium
```

The dev server is slower, because it compiles each page on its first visit. It suits a quick check while you work. Run the full suite on the build before you push.

There are two projects. `chromium` is desktop Chrome at 1280 by 720, and `mobile` is a Pixel 7. The long sweeps, such as every demo page, run on desktop only. So do the checks that run in Node. CI runs both projects.

| File | What it covers | Projects |
| --- | --- | --- |
| `site.spec.ts` | The home page and the Charts gallery. A demo page's tabs and keyboard shortcuts. The sidebar keeps its state between pages. The site's frame and the 404 page | desktop and mobile |
| `redirects.spec.ts` | Every old address has a redirect page. One address of each kind lands on its new page in one step, with its query and `#fragment`. A Theme Editor share link keeps its state, and the move works without JavaScript | desktop |
| `demos.spec.ts` | Every Charts and Stock demo draws real chart shapes and its data summary, with no console errors | desktop |
| `catalog-data.spec.ts` | The catalog covers every chart type, and every builder and snippet is whole. Runs in Node | desktop |
| `code-tab.spec.ts` | Demos that work out their data in the Code tab print code that gives the chart's own data. Runs in Node | desktop |
| `react-snippets.spec.ts` | React and TypeScript snippets import paths that exist and compile under strict TypeScript. Runs in Node | desktop |
| `tools.spec.ts` | The Map explorer, with clicks down from the world and back, and the Theme Editor, on both layouts | desktop and mobile |
| `dashboards.spec.ts` | The Dashboards gallery and every dashboard. Old dashboard links and the shared clock | desktop and mobile |
| `map-demos.spec.ts` | The Maps overview and every map example, each with its map first | desktop and mobile |
| `solutions.spec.ts` | The Solutions page and its dashboard links | desktop and mobile |
| `lens.spec.ts` | The Lens page. Its example index matches `lens/examples`. The stage and the chat work in both themes | desktop and mobile |
| `accessibility.spec.ts` | axe checks in both site themes on one page per template, the phone panels when open, and the command menu as a combobox | desktop and mobile |
| `discovery.spec.ts` | llms.txt and every link in it, robots.txt agrees with the pages' robots tag, the sitemap is valid XML and every page in it answers. One page of each kind has its canonical, its Markdown twin and JSON-LD that matches its breadcrumbs. Runs with JavaScript off | desktop |
| `markdown.spec.ts` | One Markdown twin of each kind is served as Markdown and matches its page's description. Its links lead to real pages, and demo pages link to their twin. Runs in Node | desktop |
| `snippets.spec.ts` | Every demo's standalone HTML snippet, run against the FusionCharts CDN | desktop, opt-in |

The snippet check needs internet access and takes a few minutes, so it only runs when asked:

```bash
CHECK_SNIPPETS=1 pnpm test:e2e tests/snippets.spec.ts --project=chromium
```

`react-snippets.spec.ts` compiles its snippets in the test output folder, and TypeScript finds `react` by walking up to the repo's `node_modules`. Keep that folder inside the repo: don't move it elsewhere with `--output`.

## Writing a spec

**Addresses come from the site's own code.** Take them from `ROUTES` in `src/lib/routes.ts`, or from the href helper next to each catalog, such as `chartHref`. Never write a path such as `/demos/charts` by hand. Old addresses are the exception, since they are what a redirect test checks.

**Don't import `src/lib/base-path.ts`.** It reads `import.meta.env`, which Playwright's runner lacks. `helpers.ts` has the test-side versions:

| Helper | What it does |
| --- | --- |
| `visit(page, path)` | Opens a page of the site and waits for it to hydrate |
| `hydrated(page)` | Waits for the page on screen to hydrate. Call it after a click that opens another page |
| `withBase(path)` | Adds the base path to an address you open or look for in an `href` |
| `linkTo(path)` | A CSS selector for links to a page |
| `collectErrors(page)` | Gathers console errors and page errors, to check at the end |

**Wait for hydration.** Each page arrives as finished HTML, and its React islands hydrate afterwards, often after the `load` event. A click or a key press before then does nothing. `visit()` waits for three things in turn:

1. The page has loaded. A new address shows before the new page has even read its islands.
2. Every `client:load` and `client:only` island has lost its `ssr` attribute. Astro removes it as React starts to hydrate.
3. The browser has gone idle. Listeners that effects add, such as the command menu's Ctrl+K, are then in place.

Every link loads a full page, unlike the old single-page app. So after a click that opens a page, call `hydrated(page)` before you use the new page.

**Open old addresses with `page.goto`.** Write `page.goto(withBase("/old/path"))`, not `visit()`. A redirect page has no islands, and it moves on by itself.

## Under a sub-path

`SITE_BASE` moves the whole site under a sub-path, such as `/fusion` for a GitHub Pages project site. Set it for the suite as for the build. Every spec goes through `withBase()`, so the same suite runs unchanged:

```bash
SITE_BASE=/fusion pnpm test:e2e
```

Stop any other server on port 4322 first, or Playwright reuses it and tests the wrong build.
