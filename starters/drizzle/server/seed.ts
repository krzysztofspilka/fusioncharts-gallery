import { join } from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { db } from "./db.ts";
import { countries, output } from "./schema.ts";
import { SOLAR, YEARS } from "./solar.ts";

// Makes the tables from the files in `drizzle/`, then fills them. Safe to run again.
migrate(db, { migrationsFolder: join(import.meta.dirname, "../drizzle") });
db.transaction((tx) => {
  tx.delete(output).run();
  tx.delete(countries).run();
  for (const { name, twh } of SOLAR) {
    const { id } = tx.insert(countries).values({ name }).returning().get();
    tx.insert(output)
      .values(YEARS.map((year, i) => ({ countryId: id, year, twh: twh[i] })))
      .run();
  }
});
console.log(`Saved ${SOLAR.length} countries`);
