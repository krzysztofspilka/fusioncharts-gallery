# AI readiness

How ready the FusionCharts site and this repository are for AI, checked on 23 December 2026 against the dev server and the code. AI reaches the site in four ways, one per row of the table under "What AI-ready means here". For each one, this page shows what is built and what remains. Every item ends with a way to check it.

## Findings

| # | Finding | Status | Next step |
| --- | --- | --- | --- |
| 1 | Everything a crawler needs is built, and the site has no password of its own, so crawlers and answer engines can read it | Done | None. To keep a test copy private, turn on Netlify's password protection |
| 2 | Every page has a Markdown twin at its own address plus `.md`, 379 in all. Each page links to its twin from its `<head>` | Done | None |
| 3 | `llms.txt` lists every twin, section by section, and the home page links to it. `llms-full.txt` holds the key pages in one file, about 3.4 MB | Done | None |
| 4 | Netlify's production builds ask for indexing with `SITE_INDEXING=on`. It takes effect once `SITE_URL` is an https address on the site's own domain, never a Netlify address. Then `robots.txt` lets every crawler in, and names 23 AI crawlers so each finds its own rule. Every other build stays closed, deploy previews included | Done in code | Set `SITE_URL` once the domain is chosen. Until then the live site stays closed, and the build log warns |
| 5 | Chart pages hold their data table in the HTML, so the numbers reach readers without JavaScript. Interactive pages, such as dashboards, draw most of what they show in the browser. Their twins carry it instead | Done | None |
| 6 | Every chart demo and map example has an AI prompt tab beside its code in six frameworks. The Theme Editor exports its theme the same way | Done | None |
| 7 | `AGENTS.md` is the one brief for every coding agent. `CLAUDE.md` imports it, Copilot Chat is pointed to it, and seven skills hold the project's conventions | Done | None |
| 8 | Every chart with real data names its sources wherever the chart appears, twin and structured data included. The repository's `LICENSE` keeps all rights, so nothing yet lets others reuse the site's code samples | Gap | The team chooses a licence for the samples |
| 9 | Markdown by content type, `Accept: text/markdown`, runs only on Netlify's edge, so local servers can't show it | By design | Check it on Netlify |
| 10 | No MCP server | Future | Worth it once the docs join the site |

## What AI-ready means here

| Reader | What it needs | What serves it |
| --- | --- | --- |
| AI crawlers and answer engines, such as GPTBot or ClaudeBot | Permission to read, a list of pages, and text it can quote with the right address | `robots.txt`, the sitemap, canonical links, structured data and `llms.txt` |
| AI agents browsing for a person | The content without running scripts, in a compact form | Markdown twins, `rel="alternate"` links, content negotiation and HTML data tables |
| Developers' coding assistants | Correct, current code for the chart the developer saw | The Code tabs, the AI prompt tab, and the configuration and code in each twin |
| Coding agents working on this repository | The rules, the commands and where things live | `AGENTS.md`, `CLAUDE.md`, the skills and the tests |

## Checklist

| Item | Status | Why it matters | Where it lives |
| --- | --- | --- | --- |
| `llms.txt` | Done | A guide to the site for language models, in the [llmstxt.org](https://llmstxt.org) format. One line per page, each linking to its Markdown twin | `src/pages/llms.txt.ts`, `src/lib/discovery/llms.ts` |
| `llms-full.txt` | Done | The key pages in one file, for an assistant that loads a whole site at once. At about 3.4 MB, without code or the API reference, it is too large for some tools, which can follow `llms.txt` instead | `src/pages/llms-full.txt.ts`, `src/lib/discovery/llms.ts` |
| Markdown twins | Done, 379 pages | A chart demo's twin is about 11 kB. Its HTML page is about 170 kB, most of it the sidebar's list of every demo. The twin holds everything the page explains, plus the code and the AI prompt | `src/lib/markdown/`, the `*.md.ts` endpoints in `src/pages/` |
| `rel="alternate"` links | Done | An agent on any page finds its twin without guessing. The home page also links to `llms.txt` | `src/components/site/page-head.ts`, `src/layouts/SiteLayout.astro` |
| Robots policy for AI crawlers | Done, switched by `SITE_INDEXING` and `SITE_URL` | Open only on a production build at the public address, and closed everywhere else, so a stray copy never competes with fusioncharts.com | `src/lib/discovery/robots.ts`, `src/lib/discovery/indexing.ts`, `netlify.toml` |
| Sitemap | Done, 379 addresses | Every page a crawler should read, and nothing else. Redirect pages and tile pictures stay out | `src/pages/sitemap.xml.ts` |
| Canonical links | Done | One address per page. On Netlify an old address answers with a 301 to its new page. The redirect page kept for other hosts points to the new page and carries `noindex` | `page-head.ts`, `src/pages/[...legacy].astro` |
| Structured data | Done | JSON-LD on every page, with breadcrumbs. A demo also describes its code, and a dataset that cites its sources | `src/lib/discovery/structured-data.ts` |
| Titles and descriptions | Done | Every page has its own title of 50 to 60 characters and description of 120 to 160, so search results show them whole | `src/components/site/page-head.ts`, `seo.ts` |
| Share pictures | Done | Link previews show a 1200 × 630 picture: one per section, and one per Charts and Stock demo drawn at build time from its tile | `src/lib/discovery/share-images.ts`, `src/pages/og/demos/[slug].png.ts`, `public/og/` |
| Icons and web manifest | Done | An SVG favicon with an ICO fallback, an Apple touch icon, and a manifest with 192 and 512 px icons | `public/`, `SiteLayout.astro` |
| Search checks | Done | `tests/seo.spec.ts` checks each kind of page's head and headings, and that every page in the sitemap answers 200 and names itself as canonical | `tests/seo.spec.ts` |
| Content without JavaScript | Done for chart pages | The build writes each chart's data table into the HTML. Interactive pages lean on their twins | `src/components/charts/ChartFrame.tsx` |
| Accessible charts | Done | Each chart is an image with a name for screen readers, with its numbers in a table beside it. What helps a screen reader helps an agent too | `ChartFrame.tsx`, `tests/accessibility.spec.ts` |
| AI prompt tab | Done | A short brief, shaped like an agent skill, that a coding assistant can rebuild the example from. It comes from the same model as the code, so it can't drift | `src/lib/ai-prompt.ts` |
| Code tabs in six frameworks | Done | React, TypeScript, Angular, Svelte, JavaScript, HTML. Every snippet is valid JavaScript and strict TypeScript, and the tests compile it | `src/lib/chart-export.ts` |
| `AGENTS.md` | Done | The vendor-neutral brief that most coding agents read | `AGENTS.md` |
| `CLAUDE.md` | Done | Imports `AGENTS.md` with `@AGENTS.md`, and adds notes only Claude Code needs | `CLAUDE.md` |
| Skills | Done, seven | The project's conventions as files any agent can read. Claude Code loads each one when a task matches it | `.claude/skills/*/SKILL.md` |
| Copilot instructions | Done | Copilot Chat outside VS Code reads only this file, so it points to `AGENTS.md` and repeats the hardest rules | `.github/copilot-instructions.md` |
| Tests | Done | Unit tests cover the AI prompt, the twins' addresses, the discovery files and the Markdown edge function: 77 tests, all passing. Browser specs check that every twin and every link in them resolves, and that each page's head agrees with robots.txt. Every snippet is compiled | `tests/unit/`, `tests/discovery.spec.ts`, `tests/markdown.spec.ts` |
| Content negotiation | Done, on Netlify only | An agent that asks for `text/markdown` at a page's own address gets its twin, with `Vary: Accept` | `netlify/edge-functions/markdown.ts`, `src/lib/edge/markdown.ts` |
| Data licensing and attribution | Done | Real data comes only from open sources, each named on its chart. The research files record each source's terms | `docs/real-world-data/` |
| Licence for the site's code samples | Gap | An assistant can't tell whether a snippet may go into a product | Not decided |
| MCP server | Future | It would let an assistant search demos and fetch configurations as tools, not pages | None yet |

## What is done, and why

**For crawlers and answer engines.** The site is static HTML, so every crawler gets the whole page in one request. `robots.txt` is written at build time. With `SITE_INDEXING=on` it allows every crawler. It also names each AI crawler, because some crawlers look only for their own name. It points to the sitemap, and its comments point to `llms.txt`, which robots.txt has no field for. Without the switch, the file turns every crawler away and every page carries `noindex`. Each page has one canonical address. Redirect pages for old addresses point to their new page and stay out of the index. JSON-LD describes each page. A demo is a `SoftwareSourceCode` with its configuration, and a `Dataset` that lists its sources as `isBasedOn`.

**For agents that browse.** Every page has a twin at its own address plus `.md`. The home page's twin is `/index.md`. Each HTML page links to its twin with `<link rel="alternate" type="text/markdown">`. A chart demo's twin starts with the page's copy and the data table. The sources and the FusionCharts configuration follow, and it ends with the code and the AI prompt. On Netlify, an agent that sends `Accept: text/markdown` to a page's own address gets the twin there. The edge function adds `Vary: Accept`, so caches keep the two apart. Browsers never ask for Markdown, so they always get HTML.

**For coding assistants.** Each chart demo and map example shows its code in six frameworks, beside an AI prompt tab. The prompt is a brief in the shape of an agent skill. It says what to build and how to set it up. Then it gives the data and the settings that matter. It ends with the known gotchas. It is built from the same model as the code tabs, so a chart change reaches it by itself. Real data travels with its sources, so an assistant that copies a chart copies its attribution too. `llms.txt` tells assistants to use the latest FusionCharts, and points to its documentation.

**For agents working on the repository.** `AGENTS.md` follows the agents.md format, which most coding agents read. It says how to run and check the site, and where each kind of code lives. It also sets the rules a change follows. `CLAUDE.md` imports it, so the two never drift, and adds only what Claude Code needs. Copilot Chat outside VS Code reads only `.github/copilot-instructions.md`, so that file points to `AGENTS.md` and repeats the hardest rules. The seven skills in `.claude/skills/` are plain Markdown. Claude Code loads each one when a task matches its description, and any other agent can read them as documents.

**No files for a single tool.** Each would only repeat `AGENTS.md`, which the main tools already read:

| Tool | Where it finds the brief |
| --- | --- |
| Claude Code | `CLAUDE.md`, which imports `AGENTS.md` |
| Codex, Cursor, Windsurf and Zed | `AGENTS.md`, directly |
| GitHub Copilot's cloud agent and code review | `AGENTS.md`, directly |
| Copilot Chat on GitHub.com and in IDEs other than VS Code | `.github/copilot-instructions.md`, which points to `AGENTS.md` |
| Gemini CLI | `AGENTS.md`, once a setting on each person's machine names it |

## Configured but off

**Indexing on other builds.** `SITE_INDEXING` is unset on a laptop and in CI, so `robots.txt` turns every crawler away and every page says `noindex, nofollow`. `netlify.toml` sets it to `on` for production builds only. Even there it waits for `SITE_URL` to hold an https address on the site's own domain, and the build log warns until it does. A Netlify address is refused. Netlify's deploy previews and branch deploys are never indexable. A build that isn't indexable also sends `X-Robots-Tag` with every address, so files that carry no robots tag stay out too. Why: a copy of the site anywhere else must never compete with fusioncharts.com in search.

**Content negotiation on local servers.** `astro dev` and `astro preview` don't run Netlify's edge functions. Locally a `.md` twin is still served as `text/markdown`, but `Accept: text/markdown` at a page's address gets HTML. Why: a static file can't vary by request header, so only the edge can.

## What remains

| Item | Why it waits | Who |
| --- | --- | --- |
| A licence for the code samples | A developer, or their assistant, should know a snippet may be reused. The FusionCharts library keeps its own licence | The team |
| An MCP server | Once the docs join the site, a tool that searches demos and returns a configuration beats fetching pages | Later |
| Interactive pages without JavaScript | Dashboards and map examples draw most of their content in the browser. Their twins cover it, so this matters little | Later, if at all |

## How to check

### On the dev server

The dev server runs at http://localhost:4321. Indexing is off there, so `robots.txt` is closed and pages say `noindex`.

```bash
# The guide for language models, and the full file
curl -s http://localhost:4321/llms.txt | head -20
curl -sI http://localhost:4321/llms-full.txt

# A Markdown twin and its content type, then the page's link to it
curl -sI http://localhost:4321/demos/charts/column-chart.md
curl -s http://localhost:4321/demos/charts/column-chart | grep -o '<link rel="alternate"[^>]*>'

# A page's canonical link, then its structured data, then its robots tag
curl -s http://localhost:4321/demos/charts/column-chart | grep -o '<link rel="canonical"[^>]*>'
curl -s http://localhost:4321/demos/charts/column-chart | grep -c 'application/ld+json'
curl -s http://localhost:4321/demos/charts/column-chart | grep -o '<meta name="robots"[^>]*>'

# robots.txt, closed here, and the number of pages in the sitemap
curl -s http://localhost:4321/robots.txt
curl -s http://localhost:4321/sitemap.xml | grep -c '<loc>'

# The data table is in the HTML before any script runs
curl -s http://localhost:4321/demos/charts/column-chart | grep -c '<table'

# An old address: noindex, with a canonical link to its new page
curl -s http://localhost:4321/stock | grep -o '<meta name="robots"[^>]*>\|<link rel="canonical"[^>]*>'
```

### On a build with indexing on

Run a build only when nothing else is building.

```bash
SITE_INDEXING=on SITE_URL=https://example.com pnpm build
grep -c 'User-agent' dist/robots.txt
grep -o '<meta name="robots"[^>]*>' dist/demos/charts/column-chart.html
```

The second command prints 24: one line for every crawler, then one for each of the 23 AI crawlers. The third prints `index, follow, max-image-preview:large` in place of `noindex, nofollow`.

### On Netlify

```bash
curl -sI https://<site>.netlify.app/demos/charts/column-chart.md
curl -sI -H 'Accept: text/markdown' https://<site>.netlify.app/demos/charts/column-chart
curl -s https://<site>.netlify.app/robots.txt
```

The first answers `text/markdown`, with a `Link` header naming the canonical page. The second answers with the twin and `Vary: Accept`. The third allows every crawler and lists the sitemap.

### In the repository

- **Claude Code:** start a session in the repository and run `/context all`. `CLAUDE.md` and `AGENTS.md` show under Memory files, and typing `/` lists the seven skills.
- **The AI files' unit tests** run in about two seconds:

  ```bash
  pnpm exec vitest run tests/unit/ai-prompt.test.ts tests/unit/discovery.test.ts tests/unit/markdown.test.ts tests/unit/edge.test.ts
  ```

- **The browser specs** request every page and every twin, so run them on a build, or on the dev server when nobody else is using it:

  ```bash
  PORT=4321 pnpm exec playwright test tests/discovery.spec.ts tests/markdown.spec.ts --project=chromium
  PORT=4321 pnpm exec playwright test tests/react-snippets.spec.ts --project=chromium
  ```

  The second line compiles the React and TypeScript snippets. `pnpm test:unit` checks every snippet in every framework, in `tests/unit/catalog-data.test.ts`.
- **Paths in the agent docs:** after moving a file, search `AGENTS.md` and `.claude/skills/` for its old path.
