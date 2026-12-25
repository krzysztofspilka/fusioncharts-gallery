# Contributing

How to work on the FusionCharts website as part of the team. [`README.md`](README.md) explains how the site is built, and [`docs/runbook.md`](docs/runbook.md) how it is released. Coding agents read [`AGENTS.md`](AGENTS.md), which holds the same rules in brief.

## Setup

You need Node 24 or newer and pnpm 10. `.nvmrc` names the Node version, and `packageManager` in `package.json` names the pnpm version. Corepack installs that pnpm for you:

```bash
corepack enable
pnpm install
pnpm dev
```

Open http://127.0.0.1:4321. The dev server reloads as you edit.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | The dev server on http://127.0.0.1:4321 |
| `pnpm typecheck` | `astro check`: the types in every source file |
| `pnpm lint` | ESLint over the site, with no warnings allowed |
| `pnpm knip` | Unused code and dependencies in the site |
| `pnpm test:unit` | Vitest on `tests/unit`, in about ten seconds |
| `pnpm build` | The static site, written to `dist/` |
| `pnpm preview` | Serves `dist/` on http://127.0.0.1:4322 |
| `pnpm test:e2e` | Builds, then runs the Playwright suite. [`tests/README.md`](tests/README.md) has the details |
| `pnpm gen:<name>` | Rewrites a generated data file from its sources. [`docs/data-refresh.md`](docs/data-refresh.md) lists every script, and what each needs |

To run one browser spec against the dev server, which is much faster:

```bash
PORT=4321 pnpm exec playwright test tests/<name>.spec.ts --project=chromium
```

## Branches and pull requests

1. Branch from `develop`. Name the branch after the change, such as `fix/map-tooltip`.
2. Keep a pull request to one change. Say what it changes and why. Then say how you checked it.
3. Open it against `develop`. CI runs on it:
   - the fast checks, from the third-party notices to `pnpm build`;
   - then the browser suite, on desktop Chrome and a Pixel 7.
4. CI must pass before a merge. A change to a page also needs a look in the browser, in light and dark, on desktop and phone.
5. Merging into `develop` releases the change. Netlify builds `develop` and publishes it.

Before you push, run the checks CI runs first:

```bash
pnpm typecheck && pnpm lint && pnpm knip && pnpm test:unit
```

Ask in the pull request before any of these, since each one changes what the team maintains:

- adding a dependency;
- changing an address;
- adding server code.

## Formatting

There is no Prettier, and no other formatter, on purpose:

- running one now would rewrite nearly every file, and that single commit would hide the history behind `git blame`;
- long data tables and aligned literals read better as written;
- several people often edit the same files at once, and whole-file rewrites turn small edits into conflicts.

Match the style of the file you are in. Lines run to about 120 characters. [`.editorconfig`](.editorconfig) sets the basics, such as two-space indents and LF line ends, and most editors read it. ESLint checks the rules that matter. Never run a formatter over a whole file.

## Copy

Every word on the site follows these rules, and so does every document:

- Plain English in short sentences, in sentence case.
- Never list three or more items inside one sentence. Use a list, and let the layout carry it.
- No "·" separators, and no full stop on headings or taglines.
- Captions of 60 characters or fewer. Taglines and blurbs of 40 or fewer.
- No real brands as the subject of a demo.
- In guidance, say "the latest" rather than pinning a version number, unless the version is the point.

## Real data

Charts demos and the Market & Economy demos draw real open data. Each number is confirmed by two independent sources and cited on the chart. Stock & Trading demos use real prices where open data exists. Many dashboards replay real open data too, and each names its sources. Anything else says "Simulated data", and never passes invented numbers off as real.

Use open sources only. [`docs/real-world-data/README.md`](docs/real-world-data/README.md) has the rules and what is off limits, and the `real-world-data` skill in `.claude/skills/` follows the same rules.

Two more documents go with the data:

- [`docs/data-refresh.md`](docs/data-refresh.md) lists the scripts that fetch it, and how to refresh each file;
- [`docs/legal-review.md`](docs/legal-review.md) records each source's terms. Add a new source's terms there before its data ships.

## Where things live

| To change | Look in |
| --- | --- |
| A page or an address | `src/pages/`, one file per address. Section roots are in `ROUTES` in `src/lib/routes.ts` |
| A Charts or Stock demo | `src/lib/catalog/groups/<group>.ts`, with its copy in `src/lib/catalog/content/<group>.ts` and its builder in `src/lib/builders/` |
| A dashboard | `src/components/dashboards/`, with the catalog in `src/lib/dashboards.ts` |
| A map example | `src/components/map-demos/`, with the catalog in `src/lib/map-demos.ts` |
| A comparison | The facts in `src/lib/comparisons/`. Its pages and parts sit in the `comparisons/` folders of `src/pages/` and `src/components/` |
| A connector | The catalog in `src/lib/connectors/`, with one file per section in `data/`. Its pages sit in `src/pages/connectors/`, and their parts in `src/components/connectors/` |
| A live connector page | Its words and code in `src/lib/connectors/pages.ts`, its demo in `src/components/connectors/demos/`, and its sample files in `public/data/connectors/` |
| The Theme Editor | `src/components/builder/` and `src/lib/builder/` |
| Colours and global CSS | `src/styles/global.css` |
| Security and cache headers | `public/_headers` |
| Tests | `tests/*.spec.ts` for Playwright, `tests/unit/*.test.ts` for Vitest |

[`AGENTS.md`](AGENTS.md) has the full table.

## Adding a chart demo

1. Add the entry to `src/lib/catalog/groups/<group>.ts`, with its FusionCharts type and the module in `packs` that registers it.
2. Add its copy under the same slug in `src/lib/catalog/content/<group>.ts`.
3. If no builder handles the type yet, add one in `src/lib/builders/`.
4. Give it real data with its sources, as above.
5. Run the checks. The suite renders every catalog entry, so the new demo is covered without a new test.

There is no page to add. The README's [Adding a demo](README.md#adding-a-demo) section covers the optional fields.

## Adding a dashboard

1. Add an entry to `src/lib/dashboards.ts`. Fill in every field, `packs` included, and `data` when it uses real data.
2. Create `src/components/dashboards/<Name>.tsx`, with its simulation in `<Name>.sim.ts` and its chart configs in `<Name>.charts.ts`. Add it to `LOADERS` in `registry.tsx`.
3. Add tile art in `src/components/dashboards/art/`.
4. Run the checks. `tests/dashboards.spec.ts` renders every dashboard.

[`docs/dashboards/DESIGN.md`](docs/dashboards/DESIGN.md) is the design contract every dashboard follows.

## Adding a map example

1. Add an entry to `src/lib/map-demos.ts`, with its copy and `packs`.
2. Create `src/components/map-demos/<Name>.tsx` and add it to `registry.tsx`.
3. Add tile art in `src/components/map-demos/art/`, drawn with the parts in `art/kit.tsx`.
4. Run the checks. `tests/map-demos.spec.ts` renders every example.

## Adding a comparison

The Comparisons section, at `/comparisons`, sets FusionCharts beside other charting libraries, fact by fact. Each fact cites the pages that confirm it. Each library has its own page, and the Dynamic Comparison, at `/comparisons/dynamic`, sets the ones a reader picks side by side.

1. Add `src/lib/comparisons/libraries/<slug>.ts`. It exports `library`, a `LibraryEntry` from `src/lib/comparisons/types.ts`, with:
   - a `Fact` for every researched row;
   - its `packages`, which name where its numbers are counted;
   - today's date in `checked`.
2. Give every fact at least one source, the library's own documentation first. Across the file, the sources must sit on at least two different sites. Keep each value to 40 characters or fewer.
3. Save its logo as `public/brand/libraries/<slug>.webp`.
4. Add the slug to `COMPARISON_ORDER` in `src/lib/comparisons/paths.ts`, where it should appear.
5. Run `pnpm gen:comparison-stats`. It fills in the library's counted rows in `stats.gen.ts`, such as its GitHub stars, and it needs the network.
6. Run the checks. `tests/unit/comparisons.test.ts` holds these rules, and every page of the section reads from that one file, Markdown twins and the Dynamic Comparison included.

Be fair: say plainly where another library is the better fit. Recheck the facts when a library ships a major version, and [`docs/data-refresh.md`](docs/data-refresh.md) says how often to recount.

## Adding a connector

The Connectors page, at `/connectors`, shows how to create charts from data, whatever the source. Each tile says who does the work. Some open a live page with a demo, and the rest link to the official documentation.

1. Add a tile to the group it belongs in, in the section's file under `src/lib/connectors/data/`. A tile has four parts:
   - its name;
   - one line on how it meets a chart;
   - its route;
   - its documentation link.
2. Keep the line to 80 characters, with no full stop and no version number.
3. Run the checks. `tests/unit/connectors.test.ts` holds the copy rules, and `tests/connectors.spec.ts` opens the page.

The route is a claim about who does the work. The README's [Adding a connector](README.md#adding-a-connector) section says what each route means, and what to leave out.

## Adding a live connector page

Twenty-one connectors have a page of their own at `/connectors/<slug>`, where a reader tries the connector on sample data. Such a page is for something FusionCharts does itself, or for a source a page reads in the browser. The tests refuse a page on any other route.

1. Name the slug in the tile's `page` field, in its file under `src/lib/connectors/data/`. The tile and its sidebar row then open the page in place of the documentation.
2. In `src/lib/connectors/pages.ts`, add a kind to `DemoKind`, and an entry under the same slug in `CONTENT`. Every page runs a demo of its own kind. The entry holds:
   - `demo`, the new kind;
   - `try`, a sentence or two on what the reader does;
   - `steps`, two to four short lines on how it works;
   - `code`, the few lines that matter: no comments, and 30 lines at most.
3. Write the demo as an island in `src/components/connectors/demos/`, and mount it for its kind in `ConnectorDemo.astro`. Show `SampleNote` from `demos/parts.tsx` once, so the page says its numbers are sample data.
4. Keep the sample on this site. The content security policy lets a page fetch only from the site itself, so a page that stands for an outside service reads a saved file. Name each file in `src/lib/connectors/samples.ts`, and save it under `public/data/connectors/`.
5. Add the kind's `case` to `sampleLines` in `src/lib/connectors/markdown.ts`. It prints the page's sample in its Markdown twin.
6. Add the tests' side:
   - in `tests/unit/connectors.test.ts`, the tile's name in `WITH_PAGES`, and any new sample file in the list of files it expects;
   - in `tests/connectors.spec.ts`, the demo's check under its kind in `DEMOS`.
7. Run the checks. The sidebar and the command menu pick the page up by themselves, and so do the sitemap and `llms.txt`.

Neither the page nor a sample under `public/data/` needs a change to the Netlify edge functions. A file anywhere else in `public/` may: `netlify/edge-functions/markdown.ts` lists what it skips, and `tests/unit/edge.test.ts` fails until a new kind of file is there.

## Dependencies and licences

Production dependencies ship to visitors, so each one needs a licence check:

1. Ask in the pull request before you add one.
2. Add it to `BROWSER` or `BUILD_ONLY` in `scripts/third-party-notices.mjs`. The script stops until you do.
3. Run `node scripts/third-party-notices.mjs` and commit the new [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md). CI runs the same script with `--check`, and fails when the file is out of date.

**A release must be three days old.** `minimumReleaseAge` in [`pnpm-workspace.yaml`](pnpm-workspace.yaml) sets it, so a release that is pulled back soon after it comes out never reaches an install.

- `pnpm add <package>` takes the newest release that is at least three days old.
- `pnpm add <package>@<version>` stops when that version is newer, and says so.
- To take one package sooner, name it in `minimumReleaseAgeExclude` in the same file.
- `pnpm install` from the lockfile is not affected. That is what CI and Netlify run.
- Dependabot waits the same three days before it proposes a release. Security updates don't wait.

The site's own code and content are proprietary. [`LICENSE`](LICENSE) has the terms.

## Security

- The repository is public. Never commit a secret of any kind, and never paste one into an issue or a pull request.
- `.env*` files are ignored. Keys the build needs, such as the FusionCharts licence key, live in Netlify's environment variables. The runbook lists them, and [`.env.example`](.env.example) names every variable with no values.
- A new outside host, such as a CDN, needs a change to the content security policy in `public/_headers`. Ask first. Today a page may fetch only from the site itself, and `tests/csp.spec.ts` fails when the policy blocks a page.
