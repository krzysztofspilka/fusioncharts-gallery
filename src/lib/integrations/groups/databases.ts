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
      note: SAVED_ANSWERS,
      steps: ["`schema.prisma` links each region to its countries, and each country to its years.", "`regionsSince` requests all of them in one call. The page turns each region into a stacked column."],
      files: ["prisma/schema.prisma", "server/db.ts", "web/App.tsx"],
    },
    {
      slug: "drizzle",
      name: "Drizzle",
      line: "SQL in TypeScript, drawn as a waterfall",
      kind: "project",
      docs: "https://orm.drizzle.team/docs/select",
      install: `${ADD} drizzle-orm better-sqlite3\nnpm install -D drizzle-kit`,
      note: SAVED_ANSWERS,
      steps: ["`lag()` is a window function of the database. The function places each year beside the previous one.", "The first year has no earlier value, so that year becomes the first column of the chart."],
      files: ["server/schema.ts", "server/db.ts", "web/App.tsx"],
    },
    {
      slug: "typeorm",
      name: "TypeORM",
      line: "Two classes in, a heat map out",
      kind: "project",
      docs: "https://typeorm.io/docs/query-builder/select-query-builder/",
      install: `${ADD} typeorm reflect-metadata better-sqlite3`,
      note: SAVED_ANSWERS,
      steps: ["`entities.ts` holds two classes, and TypeORM creates the tables from them.", "The query compares each year with the best year of its country. The page selects only the colors."],
      files: ["server/entities.ts", "server/db.ts", "web/App.tsx"],
    },
    {
      slug: "sqlalchemy",
      name: "SQLAlchemy and FastAPI",
      line: "Python answers, and the page draws",
      kind: "project",
      docs: "https://docs.sqlalchemy.org/en/21/orm/quickstart.html",
      install: `uv add sqlalchemy fastapi uvicorn\n${ADD}`,
      note: SAVED_ANSWERS,
      steps: ["`growth()` joins one table twice, once for each year.", "`response_model` defines the structure of a response. FastAPI checks every row against the definition before the response is sent.", "The page is plain React. The page requests an address and draws the rows in the response."],
      files: ["app/models.py", "app/db.py", "app/main.py", "web/App.tsx"],
    },
    {
      slug: "duckdb",
      name: "DuckDB",
      line: "One query over 23,000 days in a plain file",
      kind: "project",
      docs: "https://duckdb.org/docs/current/clients/node_neo/overview",
      install: `${ADD} @duckdb/node-api`,
      note: SAVED_ANSWERS,
      steps: ["`read_csv` uses the file as a table, so no import is necessary.", "The query reduces the days to one average for each month and decade. The page draws one line for each decade."],
      files: ["server/db.ts", "server/app.ts", "web/App.tsx"],
    },
  ],
};
