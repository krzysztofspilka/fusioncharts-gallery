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

`pnpm install` also installs Lens, the SDK in `lens/`. It is a pnpm workspace package, with its own checks.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | The dev server on http://127.0.0.1:4321 |
| `pnpm typecheck` | `astro check`: the types in every source file |
| `pnpm lint` | ESLint over the site and Lens, with no warnings allowed |
| `pnpm knip` | Unused code and dependencies in the site |
| `pnpm test:unit` | Vitest on `tests/unit`, in a few seconds |
| `pnpm lens:typecheck` | The Lens package's types |
| `pnpm lens:test` | The Lens test suite |
| `pnpm build` | The static site, written to `dist/` |
| `pnpm preview` | Serves `dist/` on http://127.0.0.1:4322 |
| `pnpm test:e2e` | Builds, then runs the Playwright suite. [`tests/README.md`](tests/README.md) has the details |
| `pnpm gen:<name>` | Rewrites a generated data file from its sources. Each script's header says what it reads |

To run one browser spec against the dev server, which is much faster:

```bash
PORT=4321 pnpm exec playwright test tests/<name>.spec.ts --project=chromium
```

## Branches and pull requests

1. Branch from `develop`. Name the branch after the change, such as `fix/map-tooltip`.
2. Keep a pull request to one change. Say what it changes and why. Then say how you checked it.
3. Open it against `develop`. CI runs on it:
   - the fast checks, from `pnpm audit` to `pnpm build`;
   - the Lens types and tests;
   - the browser suite, on desktop Chrome and a Pixel 7.
4. CI must pass before a merge. A change to a page also needs a look in the browser, in light and dark, on desktop and phone.
5. Merging into `develop` releases the change. Netlify builds `develop` and publishes it.

Before you push, run the checks CI runs first:

```bash
pnpm typecheck && pnpm lint && pnpm knip && pnpm test:unit
```

Add `pnpm lens:typecheck && pnpm lens:test` when the change touches `lens/`.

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

## Where things live

| To change | Look in |
| --- | --- |
| A page or an address | `src/pages/`, one file per address. Section roots are in `ROUTES` in `src/lib/routes.ts` |
| A Charts or Stock demo | `src/lib/catalog/groups/<group>.ts`, with its copy in `src/lib/catalog/content/<group>.ts` and its builder in `src/lib/builders/` |
| A dashboard | `src/components/dashboards/`, with the catalog in `src/lib/dashboards.ts` |
| A map example | `src/components/map-demos/`, with the catalog in `src/lib/map-demos.ts` |
| A comparison | The facts in `src/lib/comparisons/`. Its pages and parts sit in the `comparisons/` folders of `src/pages/` and `src/components/` |
| The Theme Editor | `src/components/builder/` and `src/lib/builder/` |
| Lens | The SDK in `lens/`, and the site's page in `src/components/lens/` |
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

The Comparisons section, at `/comparisons`, sets FusionCharts beside other charting libraries, fact by fact. Each fact cites the pages that confirm it.

1. Add `src/lib/comparisons/libraries/<slug>.ts`. It exports `library`, a `Library` from `src/lib/comparisons/types.ts`, with a `Fact` for every row.
2. Give every fact at least one source, the library's own documentation first, and keep each value to 40 characters or fewer.
3. Add the slug to `COMPARISON_ORDER` in `src/lib/comparisons/paths.ts`, where it should appear.
4. Run the checks. Every page of the section reads from that one file, Markdown twins included.

Be fair: say plainly where another library is the better fit. Recheck the facts when a library ships a major version.

## Dependencies and licences

Production dependencies ship to visitors, so each one needs a licence check:

1. Ask in the pull request before you add one.
2. Add it to `BROWSER` or `BUILD_ONLY` in `scripts/third-party-notices.mjs`. The script stops until you do.
3. Run `node scripts/third-party-notices.mjs` and commit the new [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).

The site's own code and content are proprietary. [`LICENSE`](LICENSE) has the terms.

## Security

- The repository is public. Never commit a secret of any kind, and never paste one into an issue or a pull request.
- `.env*` files are ignored. Keys the build needs, such as the FusionCharts licence key, live in Netlify's environment variables. The runbook lists them.
- A new outside host, such as a CDN, needs a change to the content security policy in `public/_headers`. Ask first.
