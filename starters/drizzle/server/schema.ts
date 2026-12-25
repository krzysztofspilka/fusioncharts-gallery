import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const countries = sqliteTable("countries", {
  id: integer().primaryKey(),
  name: text().notNull().unique(),
});

export const output = sqliteTable(
  "output",
  {
    id: integer().primaryKey(),
    countryId: integer("country_id")
      .notNull()
      .references(() => countries.id),
    year: integer().notNull(),
    /** Solar electricity made that year, in terawatt-hours. */
    twh: real().notNull(),
  },
  (table) => [index("output_country").on(table.countryId, table.year)],
);
