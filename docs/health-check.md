# Project health check

A CTO-level review of the FusionCharts demo site before it is handed to an engineering team, done on 22 December 2026. It follows Addy Osmani's agent skills for testing, code review, security, performance, CI/CD, observability and documentation. Each finding below says whether it is fixed in this round or left as a recommendation, with the reason.

## Since the move to Astro

On 23 December 2026 the site moved from Next.js to Astro, as the base of the new fusion.com. The review below describes the Next.js site. Four findings have changed since:

| # | What changed |
| --- | --- |
| 4 | Netlify's config is gone, and no host is chosen yet. CI still checks every pull request and push, now with knip too. Branch protection is still to do |
| 5 | The gain holds. The built Charts gallery is 0.58 MB of HTML, and Stock is 0.19 MB |
| 7 | Next.js and its advisories are gone. `pnpm audit --prod` now reports 9 advisories, 2 high and 7 moderate. All sit in `css-what` and `domutils`, under the SVG optimiser Astro uses while building. None reach visitors |
| 8 | Fixed. Every page is static HTML, and only its interactive parts run React in the browser |

[`astro/SPEC.md`](astro/SPEC.md) describes the site as it is now.

## Findings

| # | Area | Finding | Impact | Status |
| --- | --- | --- | --- | --- |
| 1 | Testing | About 490 browser tests and no unit tests. The test pyramid was upside down: slow feedback, and logic bugs slipped through. | High | Fixed. Vitest with 46 unit tests that run in under a second. |
| 2 | Correctness | Theme Editor: "Vertical lines" never worked, and several settings did nothing on some chart types without saying so. | High | Fixed and covered by unit tests. |
| 3 | Security | Theme Editor share links were trusted as they came. A crafted link could put HTML into chart tooltips. FusionCharts strips scripts, so nothing ran, but fake text and images could appear. | Medium | Fixed. A strict reader, with unit tests. |
| 4 | Delivery | No CI. Netlify publishes every push to `develop` with no checks. | High | Fixed in part. A GitHub Actions workflow is added. Still to do: branch protection, and publishing only when CI passes. |
| 5 | Performance | The Charts home page was 2.4 MB of HTML. Every tile picture was inlined twice, once in the HTML and once in the React payload. | High | Fixed. Tiles load small cached images, and the page is now 0.58 MB, 76% smaller. |
| 6 | Security | No security headers. | Medium | Fixed in part. Baseline headers are set. A full Content-Security-Policy is still to do. |
| 7 | Dependencies | 5 advisories, 3 high and 2 moderate, all in build tools inside Next.js. None reach visitors. A Next.js patch, 16.5.3, is out. | Low | Recommended. A 10-minute task, but it needs the dev server restarted. |
| 8 | Architecture | The layout shell is a browser component, so every page ships its code, even text-only pages. | Medium | Recommended. It matters most if docs and landing pages join this site. |
| 9 | Architecture | `src/lib/builders` is one flat folder of about 60 files, the largest 2,648 lines. `lib/builder` (Theme Editor) and `lib/builders` (demos) are easy to confuse. | Medium | Recommended. Waiting on a decision. |
| 10 | Repository | `lens/` is a separate project inside this one, with its own lockfile and modules. Personal files sit in the ignored `output/` and `tmp/` folders. | Low | Recommended. Move them out before hand-over. |
| 11 | Observability | No error reporting and no field performance data. Nobody would know if a chart broke for visitors. | Medium | Recommended. |
| 12 | Console noise | Map pages log FusionCharts warnings in development: negative widths from the colour range slider, and NaN label positions. | Low | Checked. Development only; the production build logs nothing. |
| 13 | Accessibility | Axe checks run on key pages. The phone menu was not a proper modal. | Low | Fixed. It now locks the page, takes focus and returns it on close. |

## What is in good shape

The site is fully static: no API routes, no server actions, no cookies, so there is little to attack and hosting is cheap. TypeScript runs in strict mode, and lint and knip are clean, with no unused files, exports or dependencies. Chart families load only on their own pages. Every code snippet on the site is compiled in the test suite, in both JavaScript and strict TypeScript. The browser suite covers every demo, dashboard and map example, including console errors and layout overflow.

## Testing

The suite had about 490 Playwright tests and no unit tests. Each run needs a production build and takes over three minutes. A logic bug only shows up through a browser, and only if someone wrote a test for that page. The Theme Editor shows the cost: "Vertical lines" had never worked, because FusionCharts reads a line count, `numVDivLines`, and ignores the switch the editor sent. Nothing caught it.

This round adds Vitest, with 46 unit tests in `tests/unit` covering:

- share links;
- editor settings;
- colour and contrast helpers;
- sidebar sections;
- Prev and Next;
- the chart catalog;
- the map tree and search;
- seeded data;
- tile colours.

They run in under a second (`pnpm test:unit`). Playwright no longer looks in that folder. The rule from now on: pure logic gets a unit test first, and Playwright stays for what needs a page.

The next unit tests worth writing cover the demo builders. Each one is a pure function from seed to chart config, so the shape of each config can be checked without a browser.

## Theme Editor settings

Every setting was checked on all 11 chart types by changing it with real clicks and comparing the drawn chart. One real fault and two confusing gaps turned up:

- **Vertical lines:** never worked, as above. They now draw one line between each pair of categories. On a bar chart, which lies on its side, the two grid switches swap so they still mean what you see.
- **Marker size:** seemed to do nothing, because the default style starts with markers off. It is now dimmed with "Turn on point markers to size them" until they're on. A first guess blamed FusionCharts' in-place updates; a bare-page test showed `setChartData` applies marker size correctly, so no workaround is needed.
- **Unused settings:** settings that can't apply to the chart on screen now say so instead of seeming broken. Examples are markers on columns, fill on plain lines, and the grid on pies.

After the fix, every setting changes the chart wherever it applies.

## Security

Share links (`#s=` in the editor's address) were parsed and used as they came. A crafted link could put HTML into tooltips, because FusionCharts renders tooltip labels as HTML. FusionCharts drops script handlers, so nothing ran in a test, but fake text, images or links could appear. `src/lib/builder/share.ts` now accepts only known settings with sane values and strips `<` and `>` from text. The data in a link is capped at 24 categories and 8 series.

Baseline headers are now sent with every page:

- `nosniff`;
- a strict referrer policy;
- framing limited to the site itself;
- camera, microphone and location turned off;
- HSTS.

A full Content-Security-Policy is the next step. It needs the map CDN, the inline theme script and the CodePen and StackBlitz form posts allowed first, then a test pass.

## Delivery

There was no CI: Netlify built and published every push to `develop`. `.github/workflows/ci.yml` now runs types, lint, unit tests and a build on every pull request and push. Once those pass, it runs the browser suite on desktop and phone. Two settings finish the job, and both sit outside the code:

- branch protection on `develop` and `main`, requiring CI to pass;
- in Netlify, publishing only when checks pass, or deploying from CI instead of on every push.

## Performance

The Charts home page carried every tile picture as inline SVG. The React payload repeated it, so the page was 2.4 MB of HTML, of which 2.2 MB was pictures. Tiles now load one small SVG file per demo and theme from `/thumbs/<light|dark>/<slug>.svg`. The files are generated at build time, cached, and loaded as tiles come into view. Single-series tiles now use the full palette, like their live charts.

Measured on the production build:

| Page | Before | After |
| --- | --- | --- |
| Charts home HTML | 2.42 MB | 0.58 MB |
| Stock HTML | 0.70 MB | 0.19 MB |

## Dependencies

`pnpm audit --prod` reports 5 advisories, 3 high and 2 moderate. All are in tools that Next.js uses while building: browserslist, source-map-js, semver and baseline-browser-mapping. None runs in a visitor's browser. The fix is to upgrade Next.js from 16.5.1 to 16.5.3 and, if any advisory remains, add pnpm overrides. It isn't done here because it swaps packages under the running dev server; do it at a quiet moment and restart the server. TypeScript 7 is out as a major release; plan a trial on a branch.

## Architecture and code

- **Layout shell:** the shell around every page (`AppShell`) is a browser component, so every page ships its code. That's fine for this app, where almost every page is interactive. It would weigh on text pages if docs or landing pages join. The fix is a server-rendered shell with small browser islands for the menu and the sidebar.
- **Builders folder:** the demo builders sit in one flat folder of about 60 files. `stock.ts` alone is 2,648 lines, and several dashboard simulations run from 1,100 to 1,900 lines. Suggested:
  - group builders into one folder per family;
  - rename `lib/builder` to `lib/theme-editor`;
  - split the largest files when they're next touched.
- **Pure logic:** this round moved the sidebar-section and Prev/Next logic into `src/lib`, so it can be tested without React.

## Repository

`lens/` is the FusionLens SDK project, with its own lockfile and modules inside this repository. It should become its own repository, or a proper workspace package. The ignored `output/` and `tmp/` folders hold personal files from June, including what looks like a CV; move them out of the project folder before sharing it.

## Observability

Nothing reports errors or real-world performance. For a public demo site, a light error reporter and Core Web Vitals reporting would show when a chart breaks in a visitor's browser, and on which device. Netlify's own analytics would be a start.

## Console noise on map pages

FusionCharts logs warnings on map pages in development: a negative width from the colour range slider, and NaN label positions on Route Map. They come from inside FusionCharts, while a map is measured before it has its final size. On the production build the same pages log nothing: no console errors on the map browser, the map examples or the new demos. They are tied to development only, most likely React's double mount in Strict Mode.

## Accessibility

Axe checks run on the main pages, with phone menus open. The phone sidebar is now a proper modal on every section:

- it takes focus;
- the page stops scrolling behind it;
- Escape closes it;
- focus goes back to the button that opened it.
