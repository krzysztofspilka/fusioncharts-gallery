# Project health check

Where the site and the repository stand on 29 December 2026, before hand-over. Each row says what is in place and what is left.

The first review looked at the Next.js site on 22 December 2026, before the move to Astro. It is kept in git history: `git show c04b13a:docs/health-check.md`.

## Findings

| Area | In place | Left to do |
| --- | --- | --- |
| Testing | About 1,720 Vitest unit tests, in 49 files in `tests/unit`, run in a few seconds. The real-data and snippet checks are among them, so Netlify's build runs those too. 31 Playwright specs, about 2,350 tests in all, run on desktop Chrome and a Pixel 7 | Unit tests for each family of demo builders |
| Delivery | CI checks every pull request and every push to `develop` and `main`. It builds once and runs the browser suite on that build. Every action is pinned to a commit SHA. Netlify runs the fast checks before each build | Branch protection on `develop` and `main`. Netlify doesn't wait for CI, so protection is what keeps unchecked code out |
| Security | A static site, with no cookies and no server code beyond three edge functions. One serves the Markdown twins. One passes on the free trial's sign-ups and keeps none of them. The third answers one live data source's sample feed and takes no input. A content security policy, with a hash for each inline script, lets pages fetch only from the site itself. A production build stops if the policy would be weaker, and `tests/csp.spec.ts` tests each build under its own headers. Share links are cleaned before use | The settings that live only in the Netlify UI, listed in the runbook |
| Dependencies | CI fails on a critical advisory, and when `THIRD-PARTY-NOTICES.md` is out of date. Dependabot proposes updates every week. A release must be three days old before pnpm or Dependabot takes it | `pnpm audit --prod` reports 16 advisories, 2 high and 14 moderate. Those in `css-what` and `domutils` sit under the SVG optimiser Astro runs while building. Those in `svelte` are about rendering on a server, which FusionGrid's package never does here. None reach visitors |
| Licensing | A proprietary [`LICENSE`](../LICENSE). [`THIRD-PARTY-NOTICES.md`](../THIRD-PARTY-NOTICES.md), written by a script, covers everything sent to the browser. The FusionCharts licence key comes from the build environment | Name the legal entity in `LICENSE`. Choose terms for the code samples. Make the six decisions in [`legal-review.md`](legal-review.md). Three are rated high risk, and two of those are on the live site |
| Observability | Netlify's build log, and the warning when indexing is refused | Error reporting from visitors' browsers, and Core Web Vitals |
| Architecture | Static pages with React islands. Charts load only in the browser, a family at a time | Group `src/lib/builders` by family, and rename `src/lib/builder` |
| Repository | One package with one lockfile. Every check covers all of it | Nothing at the moment |
| Documentation | [`README.md`](../README.md) and [`astro/SPEC.md`](astro/SPEC.md) describe the site. [`CONTRIBUTING.md`](../CONTRIBUTING.md) and [`runbook.md`](runbook.md) cover the team's work, and [`AGENTS.md`](../AGENTS.md) briefs coding agents | Keep them in step with the code |
| Speed and quality | Lighthouse on 15 kinds of page, against the production build with Netlify's compression and headers. On a desktop, performance is 100 on every page tried but Home, at 87. On a slow phone it is 82 to 100. Accessibility is 100 on all but the showcase, whose words start out of sight, and best practices are 100 | Home, the showcase and the largest dashboards keep a phone busy for about half a second while they start |
| Search and AI | Every page has a title and a description of its own, written by hand for the website, the guides and the stories. A test reads all 828 pages, and fails on a repeated or a wrongly sized one. Each has Open Graph and X tags with a picture, a canonical address, structured data and a Markdown twin. `llms.txt` lists them all | The Lighthouse score for SEO is 100 once the site is open to search. Until then it is 69, for that reason alone |
| Domain and search | The site answers at its Netlify address. Old addresses answer with 301s. Until the domain is set, every address sends `X-Robots-Tag`, and a Netlify address can't open the site to search | The domain decision. Until `SITE_URL` is set, the site stays out of search |

## What is in good shape

- **Static by design.** Every page is HTML written at build time, so there is little to attack and hosting is cheap.
- **Strict checks.** TypeScript runs in strict mode. Lint and knip must be clean, with no warnings allowed.
- **Code you can copy.** Every code snippet on the site is compiled in the test suite, as JavaScript and as strict TypeScript.
- **Real data with sources.** Charts and many dashboards draw open data, and each names its sources.
- **Accessible by default.** Axe runs on the main pages. Every chart keeps its data in an HTML table.

## How to repeat this check

Run the checks CI runs, then look at what CI can't see:

```bash
pnpm typecheck && pnpm lint && pnpm knip && pnpm test:unit
pnpm audit --prod
node scripts/third-party-notices.mjs --check
```

Then walk through the runbook's list of settings outside the code, in the Netlify UI and on GitHub.
