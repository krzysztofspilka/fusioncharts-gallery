# FusionCharts with DuckDB

DuckDB reads a CSV file with one row for every day since 1962, and answers with the few numbers a chart needs. There is no database to set up.

```sh
pnpm install
pnpm dev
```

Then open http://localhost:5173. `pnpm build` makes the page and `pnpm start` serves everything at http://localhost:3001.

You need Node 24 or newer, which runs TypeScript files as they are.
