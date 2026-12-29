# AGENTS.md

Instructions for AI coding agents working on this repository. It follows the [agents.md](https://agents.md) format, so any agent can read it. Claude Code reads it through `CLAUDE.md`. GitHub Copilot's agent reads it directly, and Copilot Chat is pointed here by `.github/copilot-instructions.md`.

## The project

The whole of fusioncharts.com, built with Astro: the website, the docs, about 320 live demos and the tools that run in the browser. The blog stays on WordPress.

Every page is static HTML written at build time. Only the parts with state or events run React in the browser, as islands. There is no server code, apart from two small Netlify edge functions.

| Part | Choice | Version |
| --- | --- | --- |
| Framework | Astro, `output: "static"` | 7.5.3 |
| Interactive parts | React islands through `@astrojs/react` | React 19.3.1, integration 7.1.11 |
| Styles | Tailwind CSS through `@tailwindcss/vite`, theme in `src/styles/global.css` | 4.3.5 |
| Language | TypeScript, strict | 5.9.3 |
| Charts | `fusioncharts` and `react-fusioncharts`, loaded only in the browser | 4.3.0 and 4.2.0 |
| Tests | Vitest for logic, Playwright for pages | 5.1 and 1.66 |
| Lint and dead code | ESLint with React and Astro rules, and knip | 10.17 and 6.57 |
| Runtime | Node 24 or newer, as `.nvmrc` names, and pnpm | pnpm 10.24.0 |

Read these before a larger change:

- [`docs/astro/SPEC.md`](docs/astro/SPEC.md): what the site is, its addresses and the rules it follows.
- [`README.md`](README.md): how to add each kind of demo, and the FusionCharts notes.
- [`tests/README.md`](tests/README.md): how to write a spec.
- [`docs/data-refresh.md`](docs/data-refresh.md): every data script, and how to refresh what it writes.
- [`docs/legal-review.md`](docs/legal-review.md): each data source's terms, and the decisions that wait for the owner.
- [`docs/README.md`](docs/README.md): every other document, one line each.

## Run, test and build

| Command | What it does |
| --- | --- |
| `pnpm install` | Installs the dependencies from `pnpm-lock.yaml` |
| `pnpm dev` | The dev server on http://127.0.0.1:4321. One is usually running already: see below |
| `pnpm typecheck` | `astro check`: the types in every `.astro`, `.ts` and `.tsx` file |
| `pnpm lint` | ESLint, over the site |
| `pnpm knip` | Unused code and dependencies in the site |
| `pnpm test:unit` | Vitest on `tests/unit/*.test.ts`: pure logic in Node, in seconds |
| `PORT=4321 pnpm exec playwright test tests/<name>.spec.ts --project=chromium` | One Playwright spec against the dev server |
| `pnpm build` | The static build into `dist/`. Run one build at a time |
| `pnpm preview` | Serves `dist/` on http://127.0.0.1:4322 |
| `pnpm test:e2e` | Builds, then runs the whole Playwright suite on `astro preview` at 4322, on desktop Chrome and a Pixel 7 |
| `CHECK_SNIPPETS=1 pnpm test:e2e tests/snippets.spec.ts --project=chromium` | Opt-in. Runs every standalone HTML snippet against the FusionCharts CDN, so it needs internet |
| `pnpm gen:<name>` | Rewrites a generated data file from its sources. [`docs/data-refresh.md`](docs/data-refresh.md) lists all 26 scripts, and what each needs |

CI (`.github/workflows/ci.yml`) first checks that `THIRD-PARTY-NOTICES.md` is up to date, and runs `pnpm audit --prod --audit-level=critical`. Then it runs the fast checks in the order of this table, and builds once. Once they pass, it runs `pnpm test:e2e` on both projects against that build, split over four machines. Run the same checks before anything is pushed. `tests/README.md` lists what each spec covers.

**The dev server.** One server on port 4321 serves the whole folder, and agents share it. Check with `pnpm exec astro dev status` or `curl -sI http://localhost:4321`. Never start a second one: two in one folder fight over Vite's cache. Stop only a server you started, with `pnpm exec astro dev stop`. If nothing answers on the `PORT` you give Playwright, it runs a full build itself.

## Where things live

| To change | Look in |
| --- | --- |
| A page or an address | `src/pages/`, one file per address. Section roots are in `ROUTES` in `src/lib/routes.ts`. Old addresses are in `src/lib/redirects.ts` |
| The page shell and `<head>` | `src/layouts/SiteLayout.astro`, `src/components/site/` and `src/lib/site.ts` |
| A section's sidebar | `src/components/nav/` |
| A Charts or Stock demo | The entry in `src/lib/catalog/groups/<group>.ts`, its copy in `src/lib/catalog/content/<group>.ts` |
| A demo's chart and data table | Its builder in `src/lib/builders/`. Real data is in `src/lib/real-data/`, and its research in `docs/real-world-data/` |
| The text under a demo | `src/lib/catalog/content/` for charts and stock, `src/lib/map-demos.ts` for maps. [`docs/writing-demos.md`](docs/writing-demos.md) says how to write it |
| The demo page and the chart card | `src/components/charts/`: `ChartDemoPage.astro`, `ChartFrame.tsx`, and `FrameParts.tsx` for the toolbar every chart and map card shares. `src/lib/frame-address.ts` keeps the open tab and sub-tab in the address, as in `?view=code&tab=typescript` |
| The Code, Install and AI prompt tabs | `src/lib/chart-export.ts`, with `react-snippet.ts`, `svelte-snippet.ts` and `ai-prompt.ts` beside it |
| Gallery tiles | `src/lib/thumbs/`, served by `src/pages/thumbs/[mode]/[slug].svg.ts` |
| Loading FusionCharts | `src/lib/fusion.ts`, the map CDN in `src/lib/cdn.ts`, and `src/components/FusionRender.tsx`. `src/components/charts/ChartsOnPage.astro` goes on every page that draws charts and starts the load early, and `src/lib/chart-preload.ts` adds its preload link at build time |
| Maps | `src/components/map-demos/`, the catalog in `src/lib/map-demos.ts`, the 2,154 maps in `src/lib/map-tree.ts` and `map-catalog.json`, hover in `src/lib/map-hover.ts` |
| Dashboards | `src/components/dashboards/`: `X.tsx`, `X.sim.ts` and `X.charts.ts` per dashboard, the shared engine in `kit/`, the catalog in `src/lib/dashboards.ts` |
| Theme Editor | `src/components/builder/` and `src/lib/builder/`. Not to be confused with `src/lib/builders/` |
| Solutions | `src/components/solutions/` and `src/lib/solutions.ts` |
| The menu in the header and the footer | `src/lib/menu.ts`. The header itself is `src/components/site/Header.astro`, and the row under it, on demos and docs, is in `src/lib/second-row.ts` |
| The docs, at `/docs` | The text is in `src/content/docs/<section>/<page>.md`, and [`docs/writing-docs.md`](docs/writing-docs.md) says how to write it. `src/lib/docs/outline.ts` is the table of contents, and `nav.ts` places each page in a product and a group. The pages and the example card are in `src/components/docs/` |
| The API reference | `src/lib/docs/reference/`: `settings.json` for every setting of every chart type, `api.json` for methods, events and properties. Look settings up with `node scripts/docs/settings.mjs` |
| Addresses of the old fusioncharts.com | `src/lib/redirects/`, one list for each kind of page |
| The scroll story, at `/showcase` | `src/components/story/`, with its design contract in `docs/showcase/STORY.md` |
| The website, from Home at `/` to Pricing | Its words are in `src/lib/website/`, one file per page, and `docs/website-claims.md` has the source of each claim. The parts are in `src/components/website/`. Its font is Inter |
| The assistants a prompt opens in | `src/lib/ai-assistants.ts`, with the longest prompt each link takes |
| Comparisons, at `/comparisons` | `src/lib/comparisons/`, with one file per library in `libraries/` and their order in `paths.ts`. The pages and their parts sit in the `comparisons/` folders of `src/pages/` and `src/components/`. The Dynamic Comparison, at `/comparisons/dynamic`, reads the same files. `pnpm gen:comparison-stats` writes the counted rows into `stats.gen.ts` |
| Integrations, at `/docs/integrations` and `/docs/frameworks` | The pages are Markdown in `src/content/docs/`. The catalog behind their cards is `src/lib/integrations/`, with the demos in `src/components/integrations/demos/` and the example projects in `starters/`. Cards show those files as they are, so edit the file and not a copy. `pnpm gen:integration-demos` builds the projects into `public/integrations/live/`, so never edit that folder by hand |
| A live data source in a guide | `src/lib/data-sources/`. `cards.ts` names the guide and section each card stands in, `sources.ts` holds its code, and the demo is in `src/components/data-sources/demos/`. The card is `SourceCard.astro`, on the shared `src/components/charts/ExampleFrame.tsx`. Sample data is in `samples.ts` and `public/data/sources/`. [`CONTRIBUTING.md`](CONTRIBUTING.md#adding-a-data-source) has the steps |
| The team's board, at `/roadmap`, until the website is done | `src/content/roadmap.html`, which the owner edits by hand. The dot in the corner of each page takes its color from the list that page's card is in. `src/pages/roadmap.astro` says how to remove both |
| Colours and global CSS | `src/styles/global.css`, and the theme store in `src/components/theme.tsx` |
| Markdown twins of pages | `src/lib/markdown/`, served by the `*.md.ts` endpoints in `src/pages/`. `MARKDOWN_PAGES` in `src/lib/markdown/paths.ts` lists them |
| `llms.txt`, `robots.txt`, the sitemap and structured data | `src/lib/discovery/`, served by `src/pages/llms.txt.ts`, `robots.txt.ts` and `sitemap.xml.ts`. The head links come from `src/components/site/page-head.ts` |
| Netlify edge functions | `netlify/edge-functions/`. `markdown.ts` serves Markdown by content type, and `sample-feed.ts` answers the sample feed of one live data source. Their logic is in `src/lib/edge/`, where Vitest can test it |
| Security and cache headers | `public/_headers`. The build then changes the copy in `dist/`, from `src/lib/edge/netlify-build.ts` |
| Tests | `tests/*.spec.ts` for Playwright, `tests/unit/*.test.ts` for Vitest, helpers in `tests/helpers.ts` |

## Rules for the code

- **Charts never run at build time.** FusionCharts reads `document` when imported. Load it only with `import()` inside `src/lib/fusion.ts`, in the browser: when an island mounts, or as a chart page opens, from `ChartsOnPage.astro`. Never import `fusioncharts` or `react-fusioncharts` statically.
- **Addresses come from one place.** Use `ROUTES` and the href helpers beside each catalog, such as `chartHref`. React links use `<Link href>` and Astro files use `withBase()`, so the site works under `SITE_BASE`. Never write a path such as `"/demos/maps"` by hand.
- **Hydration matches the HTML.** State that depends on the browser waits behind `useHydrated()` from `src/lib/use-hydrated.ts`.
- **Every page uses `SiteLayout`** with its own `title` and `description`.
- **Astro 7.5 only.** Check `node_modules/astro` or the official docs before an API you are unsure of. Removed APIs such as `Astro.glob()` and `<ViewTransitions />` stay out. Islands don't use React Strict Mode, because `react-fusioncharts` breaks under its double mount.
- **A new page joins the AI files.** A new demo of any kind joins by itself, through its catalog. A new kind of page needs two entries: `SITE_PAGES` in `src/lib/discovery/pages.ts`, for the sitemap and its canonical link, and `MARKDOWN_PAGES` in `src/lib/markdown/paths.ts`, with a `*.md.ts` endpoint for its twin. `tests/unit/discovery.test.ts` and `markdown.test.ts` check that the lists agree.
- **Ask first** before you:
  - add a dependency;
  - change an address;
  - add server code;
  - change a shared file, such as the layout or a config.

## Content and design rules

- **Copy.** Plain English in short sentences, in sentence case. Never list three or more items inside one sentence: let the layout carry lists. No "·" separators, and no full stop on headings or taglines. Captions of 60 characters or fewer, taglines and blurbs of 40 or fewer. No real brands as subjects.
- **Real data.** Charts demos and the Market & Economy demos draw real open data, each number confirmed by two independent sources and cited on the chart. Stock & Trading demos use real prices where open data exists. Many dashboards replay real open data, named in the `data` field of their catalog entry. Everything else is simulated and says so. Use open sources only. The `real-world-data` skill has the rules, and what is off limits.
- **Code snippets.** Every Code tab must be valid JavaScript and strict TypeScript at once, carry no comments and reproduce the chart exactly. The tests compile and compare them. Change snippet generation only when the task needs it.
- **Colour.** Never draw a whole chart in one colour: a single series takes the palette per point. Components use the theme tokens, such as `bg-surface` and `text-ink`, never raw hex. A hovered map area keeps its own colour with an outline, never a grey fill.
- **Themes.** The demos and docs are light, dark or Auto, which is the default and follows the device. The choice is set by `data-theme` on `<html>` and kept in localStorage `fc-theme`. Each chart card has its own theme menu, with Auto as the default too. The website's pages, such as Home and Pricing, are always light. Everything must work in both site themes and both chart themes.
- **Accessibility.** One `h1` per page, through `PageHeader`. Native elements first. Control borders and selected states reach 3:1 contrast. Focus rings show. Hit targets are at least 32 px, or 40 px on touch. Chart data stays in an HTML table under the chart. A surface that opens over the page holds keyboard focus until it closes, with the helpers in `src/lib/modal.ts`: fullscreen and the shortcuts sheet do, and so does the Theme Editor's code drawer. Single-key shortcuts can be switched off in the shortcuts sheet, which keeps the choice in localStorage `fc-single-keys`. `tests/accessibility.spec.ts` runs axe on the main pages.

## Working beside other agents

Several agents often work in this folder at once.

- Work only in the files your task owns. Ask the coordinator before you touch anything else.
- Re-read a file right before each edit. Shared files, such as the catalog groups or `global.css`, change under you.
- Create a file before you import it. The dev server compiles every import, so a missing module breaks pages for everyone.
- Don't run `pnpm build` or the whole `pnpm test:e2e` while others are editing. Point single specs at the dev server with `PORT=4321`.
- Don't commit, push or deploy unless the user asks.

## Security

- **No secrets in the repository.** `.env*` files are ignored, and nothing secret is ever written in a file, a commit or a message.
- **A static site.** No cookies, and no server code beyond two edge functions. One serves the Markdown twins. The other answers `/docs/data/feed.txt` with a sample reading worked out from the clock: it takes no input, and the static build holds one frozen reading at that address. Nothing is fetched from outside the site at runtime, except FusionCharts maps from its CDN. Data scripts fetch their sources only when someone runs them.
- **Content security policy** in `public/_headers`. A page may fetch only from the site itself. Scripts may come only from the site and from the `/fusioncharts/` folder of the FusionCharts CDN. `tests/csp.spec.ts` opens one page of each kind under the build's own headers, and fails when the policy blocks anything, so a page that needs another origin fails there. A new outside host needs a change to the policy: ask first.
- **Inline scripts by hash.** The build swaps `'unsafe-inline'` in `script-src` for a hash of each inline script it wrote (`src/lib/edge/csp.ts`), so the scripts the build writes run, and anything injected later is blocked. An inline event handler, such as `onload`, can't be hashed. A production build on Netlify stops when the swap can't be made, so the live site keeps its policy.
- **Share links are untrusted input.** `src/lib/builder/share.ts` accepts only known settings. From text it strips `<`, `>` and any `&` that could start a character reference, because FusionCharts shows labels in HTML tooltips.
- **Dependencies.** CI fails on a critical advisory, and when `THIRD-PARTY-NOTICES.md` is out of date. Dependabot proposes updates to `develop` every week. A release must be three days old before `pnpm add` or Dependabot takes it: `minimumReleaseAge` in `pnpm-workspace.yaml` sets that for local installs.

## Deploying

Netlify builds the `develop` branch. `netlify.toml` runs `pnpm typecheck && pnpm lint && pnpm test && pnpm build` and publishes `dist/`, so a failing check stops the deploy. The build also writes `dist/_redirects`, a forced 301 for every old address in `src/lib/redirects.ts`. Deploy only when the user asks, for example "update Netlify", and then follow the `deploy-netlify` skill. By default a round of work ends on localhost with nothing pushed.

These environment variables shape a build:

| Variable | What it does |
| --- | --- |
| `SITE_URL` | The public origin for absolute links. On Netlify it falls back to `URL` |
| `SITE_BASE` | A sub-path to serve the site under, such as `/fusion` |
| `SITE_INDEXING` | `on` opens `robots.txt` to every crawler and drops the `noindex` tag, but only on a production build whose `SITE_URL` is a public https origin on the site's own domain, never a Netlify address. Anything else keeps the site out, and sends `X-Robots-Tag` with every address |
| `PUBLIC_FUSIONCHARTS_LICENSE` | The FusionCharts licence key. Without it, charts carry the trial mark. It lives in Netlify's settings, never in the repository |

[`docs/runbook.md`](docs/runbook.md) covers releases and rollbacks. It also lists the settings that live only in the Netlify UI.

## Skills

`.claude/skills/` holds this project's conventions as skills. Each `SKILL.md` is plain Markdown, so any agent can read it. Use the one that fits the task:

| Skill | When |
| --- | --- |
| `chart-demo` | A Charts or Stock demo page, its builder, its Code or AI prompt tab, or its phone layout |
| `real-world-data` | A demo's data, caption or sources |
| `gallery-tiles` | A gallery tile, or any change to a demo's look |
| `ui-design` | Any interface work: layout, controls, cards |
| `dashboard-design` | A dashboard's layout, priorities, controls, or its charts and maps |
| `verify-ui` | Before saying a UI change works |
| `deploy-netlify` | Only when the user asks to push or update Netlify |

[`docs/ai-readiness.md`](docs/ai-readiness.md) explains how the site serves AI, from crawlers to coding assistants, and how to check each part.
