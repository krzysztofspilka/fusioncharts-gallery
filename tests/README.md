# Tests

There are two layers. Unit tests check pure logic in Node with Vitest, in about ten seconds. Browser tests run with Playwright against the built site.

## Unit tests

```bash
pnpm test:unit
pnpm test:unit:watch   # while you work
```

| File | What it covers |
| --- | --- |
| `unit/redirects.test.ts` | The list of old addresses and the Netlify `_redirects` file. Each address has one rule, and each lands on a page of the new site in one step. Every address the Next.js site had, frozen in `unit/fixtures/nextjs-addresses.ts`, still has its rule. So does every address of the old fusioncharts.com, frozen in `unit/fixtures/fusioncharts-addresses.txt` |
| `unit/website-company.test.ts` | Each customer story has its entry in search, and the reseller list holds companies only |
| `unit/trial.test.ts` | The free trial's sign-ups: what is passed on, what is turned away, and that none is lost |
| `unit/navigation.test.ts` | Which section and sidebar a page belongs to, and which chart the bracket keys open. Every demo has its own slug and one category |
| `unit/maps.test.ts` | The map tree and map search. Map addresses and the seeded sample data |
| `unit/share-link.test.ts` | Theme Editor share links. A good link round-trips, with every row the data grid allows and a palette applied in either mode, and a bad one is cleaned or refused |
| `unit/realtime-feed.test.ts` | Real-time demo feeds pause when the tab is hidden, the chart is off screen or the reader pauses them, and start paused under reduced motion. The shared clock keeps ticking when a subscriber throws |
| `unit/editor-theme.test.ts` | Theme Editor settings, the grid lines its exported code draws, and the colour and contrast checks behind them |
| `unit/thumbnails.test.ts` | Gallery tile colours match the site theme in `src/styles/global.css` |
| `unit/markdown.test.ts` | Markdown twins. Every page in the catalogs has one. Each twin has front matter and a single H1, with no HTML |
| `unit/discovery.test.ts` | robots.txt in both `SITE_INDEXING` modes, the sitemap, llms.txt and llms-full.txt, and the JSON-LD of each kind of page against schema.org's types |
| `unit/edge.test.ts` | The Netlify edge function for the Markdown twins. It sets the content type and answers `Accept` negotiation, and never sends a visitor's credentials to another site. It runs for every page and twin, and skips every static file in `public/`. A build that isn't indexable stays out of search at both addresses |
| `unit/edge-csp.test.ts` | What the build does to `_headers`. Hashes replace `'unsafe-inline'` in the content security policy, and a build that isn't indexable gets `X-Robots-Tag` for every address. The policy names no outside host to fetch from. A production build that would keep `'unsafe-inline'` stops |
| `unit/ai-prompt.test.ts` | The AI prompt tab on demos and maps, and the Theme Editor's prompt |
| `unit/ai-assistants.test.ts` | The links that open a prompt in an assistant carry the whole data, or ask for the prompt to be pasted |
| `unit/real-data.test.ts` | Every real-data module: its series, sources and copy helpers |
| `unit/dashboard-sources.test.ts` | The dashboards that replay real data, and the sources they name |
| `unit/pharma-pipeline.test.ts` | The simulated year behind the Pharma R&D Pipeline. Its panels add up every day, its trials stay inside the registry's usual sizes and lengths, and a called result moves the portfolio by what its bar promised |
| `unit/map-examples.test.ts` | Map example models, such as the route map's journey times, and hover on the newer examples. An example on real facts names sources on two sites, and every other one says it is simulated |
| `unit/drawing-caption.test.ts` | Custom drawings keep clear of their caption at every card size |
| `unit/story-numbers.test.ts` | The home page story's scales and figures |
| `unit/comparisons.test.ts` | The Comparisons section: each library's facts and sources, and its pages in the sitemap and the Markdown twins |
| `unit/data-sources.test.ts` | The live data sources in the docs. Each card stands in the guide and section it names, once. It has short words, its code in every framework and sample files of this site, and the rows a demo parses itself are read right. The Markdown twins carry the code and the samples. The sample feed gives the same answer from the Astro endpoint and from the edge function |
| `unit/integrations.test.ts` | The integrations: each has short copy, one page of the docs and a place in its Markdown twin. The code the cards show exists, the example projects share the same chart files, no demo is older than its project, and the figures match the confirmed data, in the projects that keep them as CSV or JSON too |
| `unit/catalog-data.test.ts` | The catalog covers every chart type, and every builder and snippet is whole. Real demos ignore the seed and cite two sources or more, and simulated ones say so |
| `unit/chart-fullness.test.ts` | Every bar and column chart has at least five bars, and a line with few points shows a dot on each |
| `unit/frame-address.test.ts` | The address that opens a card at one tab, and the one inside it |
| `unit/demo-texts.test.ts` | The text under every demo against the rules of `docs/writing-demos.md`: its shape, its voice and the length of its lists |
| `unit/chart-question.test.ts` | The heading over a demo's description asks what the chart is, with every word of its name |
| `unit/families.test.ts` | Which chart types are built from which. Every variant sits in one family, and a parent goes by its full name |
| `unit/data-stories.test.ts` | Each data story opens with a question and three numbers, moves its chart with every step and closes with its source |
| `unit/story-cards.test.ts` | The cards of the data stories show numbers that their story gives too |
| `unit/docs.test.ts`, `unit/docs-literal.test.ts` | The docs as a whole: every page has one place, every chart type a guide and every old address an answer. Then the reader of a live example's settings |
| `unit/crypto-trading.test.ts` | The practice account of Crypto Trading adds up through the whole day, from the market and the costs |
| `unit/code-tab.test.ts` | Demos that work out their data in the Code tab print code that gives the chart's own data. Every Svelte snippet runs too |
| `unit/stock.test.ts` | The Stock & Trading builders. Each demo builds its config and table, and the indicator maths matches the code printed beside it |
| `unit/math.test.ts` | The shared number helpers in `src/lib/math.ts`, such as `clamp` and the seeded normal draw |
| `unit/projections.test.ts` | Map projections. Places land where they should on the Europe and world maps, and distances and the sun's position are right |
| `unit/og-text.test.ts` | Share pictures draw their text as outlines, in the right place and size |
| `unit/versions.test.ts` | The FusionCharts CDN address names the version of `fusioncharts` that is installed |
| `unit/us-spelling.test.ts` | The site's copy is in US spelling. It reads the strings a reader sees in the source, the Astro files and the map wiki, and fails on a UK spelling. Its header lists what it leaves alone, such as source names and code |
| `unit/api-reference.test.ts` | Each demo's API reference link goes to an attributes page the FusionCharts docs have. It uses no network: `unit/fixtures/docs-attribute-pages.ts` holds the docs' list |
| `unit/chart-preload.test.ts` | The build gives a page with a chart one preload link for FusionCharts, under the site's base path, and no other page |
| `unit/highlight.test.ts` | The colors of code. No character of an example gets lost, and each language's words get their color |
| `unit/ribbon.test.ts` | The ribbon in the opening of the home page finds the place under the mouse, and nothing beside it |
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

There are two projects. `chromium` is desktop Chrome at 1280 by 720, and `mobile` is a Pixel 7. The long sweeps, such as every demo page, run on desktop only. So do the checks that run in Node, and the check of the security headers. CI runs both projects.

| File | What it covers | Projects |
| --- | --- | --- |
| `site.spec.ts` | The home page and the Charts gallery. A demo page's tabs and keyboard shortcuts, which the shortcuts sheet can switch off. Fullscreen keeps the keyboard inside the card. The sidebar keeps its state between pages. The site's frame and the 404 page | desktop and mobile |
| `website.spec.ts` | Every page of the website fits a small phone and logs no errors. On Home, the industries, the developer features and the chat answer real clicks. Motion stops on request, and without WebGL the pictures stand still | desktop and mobile |
| `free-trial.spec.ts` | The sign-up of the free trial, with every answer of the server made up. No test sends a real one | desktop and mobile |
| `data-stories.spec.ts` | The overview opens every story, and reading on changes the chart. The words stand on their own without it | desktop and mobile |
| `docs.spec.ts` | Every live example of the docs draws, and the parts a reader uses work, from the example card to the search | desktop and mobile |
| `redirects.spec.ts` | Every old address has a redirect page. One address of each kind lands on its new page in one step, with its query and `#fragment`. A Theme Editor share link keeps its state, and the move works without JavaScript | desktop |
| `demos.spec.ts` | Every Charts and Stock demo draws real chart shapes and its data summary, with no console errors | desktop |
| `react-snippets.spec.ts` | React and TypeScript snippets import paths that exist and compile under strict TypeScript. Runs in Node | desktop |
| `chart-card.spec.ts` | The chart card. Drag demos drag for real and reset. The theme menu keeps its choice, and breadcrumbs lead back to the gallery | desktop and mobile |
| `scroll.spec.ts` | The mouse wheel scrolls the page over a time series chart | desktop |
| `tools.spec.ts` | The Map explorer, with clicks down from the world and back, and the Theme Editor, on both layouts. The editor's code drawer opens as a dialog that takes the focus | desktop and mobile |
| `dashboards.spec.ts` | The Dashboards gallery and every dashboard. Old dashboard links and the shared clock | desktop and mobile |
| `dashboards-real-*.spec.ts` | The dashboards that replay real data, in six files by field, such as `dashboards-real-energy.spec.ts`. Each labels what is real and what is simulated, and names its sources. Every control answers a real click | desktop and mobile |
| `map-demos.spec.ts` | The Maps overview and every map example, each with its map first | desktop and mobile |
| `solutions.spec.ts` | The Solutions page and its dashboard links | desktop and mobile |
| `comparisons.spec.ts` | The Comparisons section, from its overview to one comparison with its sources. The Dynamic Comparison adds and removes libraries, and keeps them in the address | desktop and mobile |
| `data-sources.spec.ts` | Every live data source in its guide: the card, its code, and its demo answering real typing, picks, a pasted range and a file | desktop and mobile |
| `integrations.spec.ts` | The integrations in the docs: every tile, then each card. Every demo draws, answers a real click with a new drawing and takes the card's theme | desktop and mobile |
| `notice.spec.ts` | What only the team sees, until the launch: the black line at the top, the dot in the corner, and the board at `/roadmap` | desktop and mobile |
| `accessibility.spec.ts` | axe checks in both site themes on one page per template, the phone panels when open, and the command menu as a combobox | desktop and mobile |
| `discovery.spec.ts` | llms.txt and every link in it, robots.txt agrees with the pages' robots tag, the sitemap is valid XML and every page in it answers. One page of each kind has its canonical, its Markdown twin and JSON-LD that matches its breadcrumbs. Runs with JavaScript off | desktop |
| `markdown.spec.ts` | One Markdown twin of each kind is served as Markdown and matches its page's description. Its links lead to real pages, and demo pages link to their twin. Runs in Node | desktop |
| `seo.spec.ts` | What search engines and link previews read, with JavaScript off, from each page's head to its headings. Every page in the sitemap names itself as canonical | desktop |
| `showcase.spec.ts` | The home page's scroll story. Every chapter's chart draws, and the scene follows the scroll. Reduced motion stops it. On a narrow screen each line comes in with the scroll and stays at the foot of the screen, and a phone's address bar never moves the scene | desktop and mobile |
| `csp.spec.ts` | The build under its own security headers, from `dist/_headers`. One page of each kind works with nothing blocked. A script injected into a page is refused, and so is a fetch from another site. It needs the build, so it skips on the dev server | desktop |
| `snippets.spec.ts` | Every demo's standalone HTML snippet, run against the FusionCharts CDN | desktop, opt-in |

The snippet check needs internet access and takes a few minutes, so it only runs when asked:

```bash
CHECK_SNIPPETS=1 pnpm test:e2e tests/snippets.spec.ts --project=chromium
```

`csp.spec.ts` checks the built policy, which the dev server and `astro preview` never send by themselves. Run it with no `PORT` set, so Playwright builds the site and serves that build: `pnpm test:e2e tests/csp.spec.ts --project=chromium`. In CI it fails if the server is not serving `dist/`.

Maps other than `world` and `usa` load from the FusionCharts CDN, in the tests as on the site. So `map-demos.spec.ts` and `tools.spec.ts` need internet access too, and a slow CDN shows up there first.

`react-snippets.spec.ts` runs in Node, but it stays a Playwright spec. It compiles every snippet under strict TypeScript, which takes far longer than a unit test should, and it writes the snippets into Playwright's output folder. TypeScript finds `react` by walking up from there to the repo's `node_modules`. Keep that folder inside the repo: don't move it elsewhere with `--output`.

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
| `chartsDrawn(page)` | Waits until every chart on the page has loaded and drawn, so the layout is final |
| `ticked(page)` | Waits for a live dashboard or map to move on by one step |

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
