---
name: real-world-data
description: Use when adding a chart demo, changing what a Charts or Stock demo shows, or fixing its data, captions or sources. Charts and Market & Economy demos show real, positive facts confirmed by at least two independent open sources, never invented sample data. Stock & Trading demos use real open prices where they exist and say "Simulated data" where none does.
---

# Real-world data in chart demos

Every demo in the Charts section shows real, positive, tangible facts: nature, the cosmos, history, records, science. Each number is confirmed by at least two independent sources, and the chart says where it comes from.

The Stock page follows the same rule wherever open data exists:

- **Market & Economy:** all 10 demos draw real open data, such as Fed exchange rates and Treasury yields. `docs/real-world-data/market.md` has the research.
- **Stock & Trading:** real prices where an open source publishes them. A short list stays simulated, because no open source publishes what they need, such as trading volume or an order book. Those demos print "Simulated data: …" and cite nothing. `SIMULATED` in `tests/unit/catalog-data.test.ts` lists them, and `docs/real-world-data/stock.md` holds the research.
- **Dashboards and map examples:** many dashboards replay real open data, named in the `data` field of their entry in `src/lib/dashboards.ts`. Map examples built on real facts say so in `src/lib/map-demos.ts`. The rest stay simulated and say so.

The mechanism, the helpers and a worked example are in `docs/real-world-data/README.md`. Read it first. The research behind every demo is in the other files in that folder, one per group.

## Choosing a topic

- Positive or neutral subjects only. No companies or brands as the subject, no tragedies, no politics that divide.
- Peculiar and specific beats generic. "Daylight in Tromsø through 2026" beats "Monthly temperatures".
- The topic must suit the chart type. A Sankey needs real flows; a box plot needs real samples.
- Keep topics varied: grep `docs/real-world-data/*.md` so you don't reuse one another demo already has.

## Licensing

Use open sources only: data that is free to reuse, or plain facts. Record each source's terms in the group's research file.

Never use:

- crypto-exchange data, whose terms forbid republishing it;
- index-provider levels, such as the S&P 500 or the VIX;
- a single company's prices or figures.

Public-domain government data, such as the Federal Reserve's or the EIA's, is the safest start. Data under CC BY, such as the World Bank's, is fine, because every chart names its source.

## Confirming the numbers

- Read each source yourself, then record its name, URL and the date you read it in the group's research file.
- Two outlets repeating one publisher don't count as independent. A meta-analysis and a study inside it aren't independent either.
- When sources disagree, prefer, in order:
  1. a second source that matches;
  2. narrowing the data to what both agree on, such as fewer countries, one shared definition or a shorter span;
  3. a different topic.

  Mark it "partly" only as a last resort, with the reason in the research file.
- If a figure has an official keeper, such as a record body or a national statistics office, name it in the note.
- Long market series come from a script, not by hand. `pnpm gen:market-data` and `pnpm gen:stock-data` download the sources, check one publisher against the other and rewrite the data blocks. Nothing is fetched at runtime.

## Wiring it in

- Data goes in `src/lib/real-data/<group>.ts`, keyed by slug, with `copy`, `data`, `note` and `sources` (two or more, each a name and a URL).
- Lazily loaded builder families get their own `<group>-<family>.ts` module, kept out of `REAL`, such as `market-economy.ts` for the `market` family.
- Builders read real data with `needReal` or `realData`. Use `copyAttrs` for the caption and the "Source: A and B" line, and spread `...cited(set)`.
- Real data ignores the seed. The chart must look the same for every seed.

## Copy rules

- The caption is 60 characters or fewer; a tagline is 40 or fewer. Sentence case, with no full stop on headings.
- Plain English and short sentences. Never list 3 or more items inside one sentence; let the layout carry lists.
- Don't use "·" as a separator.
- Charts stay colourful: a whole chart is never one colour, and a single series takes the palette per point.

## Checks

- `pnpm typecheck`, `pnpm lint`, `pnpm knip` and `pnpm test:unit`. Three unit tests hold the data rules:
  - `tests/unit/real-data.test.ts` checks every module.
  - `tests/unit/catalog-data.test.ts` checks that real demos ignore the seed and carry the "Source:" line and two sources. It also checks that the `SIMULATED` Stock demos say "Simulated data:" and cite nothing.
  - `tests/unit/code-tab.test.ts` checks that the Code tab reproduces the chart exactly.
- Against the dev server: `PORT=4321 pnpm exec playwright test tests/react-snippets.spec.ts --project=chromium`, which compiles the snippets.
- Look at the demo in both chart themes at 1280 and 390 px. Then check its gallery tile; the `gallery-tiles` skill covers how.
