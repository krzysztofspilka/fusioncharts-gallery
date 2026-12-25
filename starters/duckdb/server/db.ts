import { join } from "node:path";
import { DuckDBInstance } from "@duckdb/node-api";

const FILE = join(import.meta.dirname, "../data/day-length.csv");
const duckdb = await (await DuckDBInstance.create(":memory:")).connect();

export interface Answer {
  /** The average for each month and decade, in thousandths of a second over 24 hours. */
  rows: { decade: number; month: number; ms: number }[];
  /** How many days went into the averages, and how long the whole question took. */
  days: number;
  took: number;
}

/** DuckDB reads the CSV file as if it were a table. Nothing is loaded in advance. */
export async function byMonth(since: number): Promise<Answer> {
  const start = performance.now();
  const reader = await duckdb.runAndReadAll(
    `select (year(day) // 10 * 10)::integer as decade, month(day)::integer as month, round(avg(ms), 3)::double as ms, count(*)::integer as days
     from read_csv($file)
     where year(day) >= $since
     group by all
     order by all`,
    { file: FILE, since },
  );
  const rows = reader.getRowObjectsJson() as unknown as (Answer["rows"][number] & { days: number })[];
  return { rows, days: rows.reduce((sum, { days }) => sum + days, 0), took: Math.round(performance.now() - start) };
}
