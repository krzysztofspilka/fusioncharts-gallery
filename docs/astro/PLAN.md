# Plan: phase 1, moving to Astro

Phase 1 is done. This page records how the move was split up and what each part delivered. It ends with the follow-ups. [`SPEC.md`](SPEC.md) describes the site as it is now.

## How the work was split

A lead built the foundation and the first pages. Four packages then ran side by side, each owning its own files. Only package D ran builds, and only once the others had finished. The lead reviewed the whole change last.

```text
          ┌── A: Maps ─────────────────────┐
lead ─────┼── B: Dashboards, Solutions ────┼── D, second phase: the only builds ── lead review
          ├── C: Theme Editor, Lens ───────┤
          └── D, first phase: specs ───────┘
```

## What each part delivered

| Part | Status | Delivered | Proof |
| --- | --- | --- | --- |
| Foundation, by the lead | Done | Astro 7 with React islands, and Next.js removed. The site shell, with one sidebar island per section. Addresses in one place, and a redirect page for each old address. The home page. Charts and Stock, with all 273 demo pages. Tile pictures and the 404 page. Tooling and CI | 45 scripted behaviour checks. A sweep of all 273 demo pages found no console errors. Screenshots matched the Next.js site at 1440 px and 390 px, in both themes |
| A: Maps | Done | The Maps overview and the map browser. The 17 examples, each wrapped by `MapExamplePage`. `MapExplorer` moved into `components/map-demos/` | 20 pages, with 43 behaviour checks |
| B: Dashboards, Solutions and Draft | Done | The Dashboards gallery and all 30 dashboards. The Solutions and Draft pages | All 30 dashboards, with 60 sweep checks |
| C: Theme Editor and Lens | Done | `/tools/theme-editor`, a browser-only island with a loading box. `/tools/lens`, with `lens.css` moved into `components/lens/` | 36 clicked checks on the editor and 12 on Lens |
| D: Tests, tooling and docs | Done | Every spec moved to the new addresses, plus `redirects.spec.ts`. The `src/app` exclusions removed and knip made clean. The docs rewritten for Astro | 532 browser tests pass and 10 skip by design, on the build and under `SITE_BASE=/fusion` |
| Final review, by the lead | Done | Stale comments fixed, and the docs brought in line with the code | Every check rerun on the final tree, as below |

## Final checks

These ran on the finished tree, in CI's order:

| Command | Result |
| --- | --- |
| `pnpm typecheck` | 0 errors and 0 warnings. The 34 hints are unused parameters in `src/lib/thumbs`, older than the move |
| `pnpm lint` | Clean |
| `pnpm knip` | Clean |
| `pnpm test:unit` | 51 tests in 6 files pass |
| `pnpm build` | 751 static HTML pages, with no server code |
| `pnpm test:e2e` | 532 pass and 10 skip by design, on desktop Chrome and a Pixel 7 |

## Follow-ups

None of these blocked phase 1. They are listed roughly by how soon they matter.

| Follow-up | Why it waits, or what it needs | Status on 24 December 2026 |
| --- | --- | --- |
| Choose a host and a domain | Set `SITE_URL`, and `SITE_BASE` for a sub-path, at build time. Add a deploy workflow once the host is known | Host chosen: Netlify builds `develop`. The domain is still open, see [`../runbook.md`](../runbook.md) |
| Real 301 redirects | A host that supports them can serve the list in `src/lib/redirects.ts`. The redirect pages keep working until then | Done on Netlify: the build writes `_redirects` from the same list |
| A full Content-Security-Policy | Needs the host. It must allow the map CDN and the inline theme script. The CodePen and StackBlitz form posts need room too | Done, with a hash for each inline script |
| Branch protection on `develop` and `main` | A repository setting, outside the code | Open. A repository setting, listed in the runbook |
| Home page content | A later phase decides it. Its home is `src/pages/index.astro` | Done: the scroll story |
| New kinds of page, such as docs and forms | Their homes are reserved in SPEC.md. Forms need a form service or an Astro adapter first | Open. Comparisons joined at `/comparisons` |
| Index pages for `/demos` and `/tools` | Both return the 404 page today. Decide whether they get pages or redirect to their first section | Open |
| Error reporting and Core Web Vitals | Needs a chosen service | Open |
| Group the builders by family, and rename `lib/builder` | From the health check. `lib/builder` holds the Theme Editor's logic and is easy to mix up with `lib/builders` | Open |
| Move `lens/` out, or make it a workspace package | It is the SDK's own project, with its own lockfile | Done: a pnpm workspace package, with its own CI job |
| Build-tool advisories | `pnpm audit --prod` reports advisories in the SVG optimiser Astro uses while building. None reach visitors | Open. CI fails only on a critical one |
| Two live controls to check by hand | Under scripted pointer moves, the stock crosshair didn't show, and Spin didn't change its pressed state. The Next.js site behaved the same, so the move didn't cause it | Open |
