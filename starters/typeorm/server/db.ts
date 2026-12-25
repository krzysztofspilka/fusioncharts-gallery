import { join } from "node:path";
import { DataSource } from "typeorm";
import { Country, Output } from "./entities.ts";

export const db = new DataSource({
  type: "better-sqlite3",
  database: join(import.meta.dirname, "../solar.db"),
  entities: [Country, Output],
  // Makes the tables from the classes. In production, use migrations instead.
  synchronize: true,
});

export interface Cell {
  country: string;
  year: number;
  /** That year's output as a percentage of the country's best year. */
  share: number;
}

/** One query for the whole heat map: every year, against the best year of its country. */
export const heat = (since: number) =>
  db
    .getRepository(Output)
    .createQueryBuilder("output")
    .innerJoin("output.country", "country")
    .select("country.name", "country")
    .addSelect("output.year", "year")
    .addSelect((best) => best.select("round(100 * output.twh / max(other.twh))").from(Output, "other").where("other.countryId = country.id"), "share")
    .where("output.year >= :since", { since })
    .orderBy("country.id")
    .addOrderBy("output.year")
    .getRawMany<Cell>();
