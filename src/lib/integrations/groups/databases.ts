import { ADD } from "@/lib/integrations/groups/add";
import { SAVED_ANSWERS } from "@/lib/integrations/live";
import type { IntegrationGroup } from "@/lib/integrations/types";

/** The back end of a chart: a database, the library that asks it, and a page that draws the answer. */
export const DATABASES: IntegrationGroup = {
  id: "databases",
  title: "Databases and ORMs",
  tint: "amber",
  items: [
    {
      slug: "prisma",
      name: "Prisma",
      line: "Related tables become a stacked chart",
      kind: "project",
      docs: "https://www.prisma.io/docs/orm",
      // Prisma's own docs keep SQLite on this version for now.
      install: `${ADD} @prisma/client@7 @prisma/adapter-libsql@7\nnpm install -D prisma@7`,
      try: "Drag the first year.",
      note: SAVED_ANSWERS,
      steps: ["`schema.prisma` ties a region to its countries, and a country to its years.", "`regionsSince` asks for all of them in one call. The page turns each region into a stacked column."],
      files: ["prisma/schema.prisma", "server/db.ts", "web/App.tsx"],
    },
    {
      slug: "drizzle",
      name: "Drizzle",
      line: "SQL in TypeScript, drawn as a waterfall",
      kind: "project",
      docs: "https://orm.drizzle.team/docs/select",
      install: `${ADD} drizzle-orm better-sqlite3\nnpm install -D drizzle-kit`,
      try: "Pick a country.",
      note: SAVED_ANSWERS,
      steps: ["`lag()` is a window function of the database. It sets each year beside the one before.", "The first year has nothing to compare with, so it becomes the first column of the chart."],
      files: ["server/schema.ts", "server/db.ts", "web/App.tsx"],
    },
    {
      slug: "typeorm",
      name: "TypeORM",
      line: "Two classes in, a heat map out",
      kind: "project",
      docs: "https://typeorm.io/docs/query-builder/select-query-builder/",
      install: `${ADD} typeorm reflect-metadata better-sqlite3`,
      try: "Drag the first year.",
      note: SAVED_ANSWERS,
      steps: ["`entities.ts` holds two classes, and TypeORM makes the tables from them.", "The query sets each year against the best one of its country. The page only picks the colors."],
      files: ["server/entities.ts", "server/db.ts", "web/App.tsx"],
    },
    {
      slug: "sqlalchemy",
      name: "SQLAlchemy and FastAPI",
      line: "Python answers, and the page draws",
      kind: "project",
      docs: "https://docs.sqlalchemy.org/en/21/orm/quickstart.html",
      install: `uv add sqlalchemy fastapi uvicorn\n${ADD}`,
      try: "Drag the year to compare with.",
      note: SAVED_ANSWERS,
      steps: ["`growth()` joins one table twice, once for each year.", "`response_model` says what an answer looks like. FastAPI checks every row against it before it leaves.", "The page is plain React. It asks for an address and draws the rows it gets."],
      files: ["app/models.py", "app/db.py", "app/main.py", "web/App.tsx"],
    },
    {
      slug: "duckdb",
      name: "DuckDB",
      line: "One query over 23,000 days in a plain file",
      kind: "project",
      docs: "https://duckdb.org/docs/current/clients/node_neo/overview",
      install: `${ADD} @duckdb/node-api`,
      try: "Drag the first decade.",
      note: SAVED_ANSWERS,
      steps: ["`read_csv` uses the file as a table, so there is nothing to import first.", "The query turns the days into one average for each month and decade. The page draws a line for each decade."],
      files: ["server/db.ts", "server/app.ts", "web/App.tsx"],
    },
  ],
};
