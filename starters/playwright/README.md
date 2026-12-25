# Playwright and FusionCharts

A test that waits for the chart, clicks a real bar and compares a picture of the result.

    pnpm install
    pnpm exec playwright install chromium
    pnpm test

The reference picture was made on a Mac. On another system the first run makes a new one, and the next run compares with it.
