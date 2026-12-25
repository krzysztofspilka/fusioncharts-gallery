# FusionCharts with Prisma

Regions, countries and years live in three tables that know each other. One typed question brings them back as the nested rows a stacked chart takes.

```sh
pnpm install
pnpm seed
pnpm dev
```

Then open http://localhost:5173. `pnpm build` makes the page and `pnpm start` serves everything at http://localhost:3001.

Prisma recommends version 7 for SQLite, so this project stays on it.

You need Node 24 or newer, which runs TypeScript files as they are.
