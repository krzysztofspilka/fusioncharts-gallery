# Tests

End-to-end and data tests run with Playwright.

```bash
pnpm test:e2e
```

Playwright builds the app and serves the production build on 127.0.0.1:3000. If a server is already running on that port it reuses it. To test the production build while a dev server is running, pick another port:

```bash
PORT=3100 pnpm test:e2e
```

| File | What it covers | Projects |
| --- | --- | --- |
| `catalog-data.spec.ts` | Catalog completeness, data builders, Shuffle and code snippets, checked in Node without a browser | desktop |
| `demos.spec.ts` | Every demo page renders real chart geometry without console errors and reshuffles its data | desktop |
| `site.spec.ts` | Navigation, gallery, chart page tabs and the 404 page | desktop and mobile |
| `tools.spec.ts` | Advanced demos, Map Explorer and Chart Builder | desktop and mobile |
| `accessibility.spec.ts` | axe checks on the main pages | desktop and mobile |
| `snippets.spec.ts` | Runs every demo's standalone HTML snippet against the FusionCharts CDN | desktop, opt-in |

The snippet check needs internet access and takes a few minutes, so it only runs when asked:

```bash
CHECK_SNIPPETS=1 pnpm test:e2e tests/snippets.spec.ts --project=chromium
```
