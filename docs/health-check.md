# Project health check

Where the site and the repository stand on 24 December 2026, before hand-over. Each row says what is in place and what is left.

The first review looked at the Next.js site on 22 December 2026, before the move to Astro. It is kept in git history: `git show c04b13a:docs/health-check.md`.

## Findings

| Area | In place | Left to do |
| --- | --- | --- |
| Testing | About 190 Vitest unit tests in `tests/unit` run in seconds. 26 Playwright specs run on desktop Chrome and a Pixel 7. Lens has its own suite of over 3,700 tests | Unit tests for each family of demo builders |
| Delivery | CI checks every pull request and every push to `develop` and `main`. It builds once and runs the browser suite on that build. Every action is pinned to a commit SHA. Netlify runs the fast checks before each build | Branch protection on `develop` and `main`. Netlify doesn't wait for CI, so protection is what keeps unchecked code out |
| Security | A static site, with no cookies and no server code beyond one edge function. A content security policy, with a hash for each inline script. Share links are cleaned before use. The Lens AI relay is closed by default | The settings that live only in the Netlify UI, listed in the runbook |
| Dependencies | CI fails on a critical advisory. Dependabot proposes updates every week | `pnpm audit --prod` reports 9 advisories, 2 high and 7 moderate, all in `css-what` and `domutils`. They sit under the SVG optimiser Astro runs while building, and none reach visitors |
| Licensing | A proprietary [`LICENSE`](../LICENSE). [`THIRD-PARTY-NOTICES.md`](../THIRD-PARTY-NOTICES.md), written by a script, covers everything sent to the browser. The FusionCharts licence key comes from the build environment | Name the legal entity in `LICENSE`. Choose terms for the code samples |
| Observability | Netlify's build log, and the warning when indexing is refused | Error reporting from visitors' browsers, and Core Web Vitals |
| Architecture | Static pages with React islands. Charts load only in the browser, a family at a time | Group `src/lib/builders` by family, and rename `src/lib/builder` |
| Repository | Lens is a pnpm workspace package. ESLint covers it, and CI runs its types and tests. | knip skips Lens. A review of its public exports would let knip cover it too |
| Documentation | [`README.md`](../README.md) and [`astro/SPEC.md`](astro/SPEC.md) describe the site. [`CONTRIBUTING.md`](../CONTRIBUTING.md) and [`runbook.md`](runbook.md) cover the team's work, and [`AGENTS.md`](../AGENTS.md) briefs coding agents | Keep them in step with the code |
| Domain and search | The site answers at its Netlify address. Old addresses answer with 301s | The domain decision. Until `SITE_URL` is set, the site stays out of search |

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
pnpm lens:typecheck && pnpm lens:test
pnpm audit --prod
node scripts/third-party-notices.mjs --check
```

Then walk through the runbook's list of settings outside the code, in the Netlify UI and on GitHub.
