import "reflect-metadata";
import { db } from "./db.ts";
import { Country } from "./entities.ts";
import { SOLAR, YEARS } from "./solar.ts";

// Safe to run again: it starts from empty tables. Saving a country saves its years with it.
await db.initialize();
const countries = db.getRepository(Country);
await countries.createQueryBuilder().delete().execute();
await countries.save(SOLAR.map(({ name, twh }) => ({ name, output: YEARS.map((year, i) => ({ year, twh: twh[i] })) })));
console.log(`Saved ${await countries.count()} countries`);
await db.destroy();
