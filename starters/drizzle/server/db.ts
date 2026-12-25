import { join } from "node:path";
import { asc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { countries, output } from "./schema.ts";

export const db = drizzle(join(import.meta.dirname, "../solar.db"));

/** What each year made, and what it added to the year before. The database does the sum in a window function. */
export const stepsOf = (country: string) =>
  db
    .select({
      year: output.year,
      twh: output.twh,
      added: sql<number | null>`round(${output.twh} - lag(${output.twh}) over (order by ${output.year}), 1)`,
    })
    .from(output)
    .innerJoin(countries, eq(countries.id, output.countryId))
    .where(eq(countries.name, country))
    .orderBy(asc(output.year));

export type Step = Awaited<ReturnType<typeof stepsOf>>[number];
