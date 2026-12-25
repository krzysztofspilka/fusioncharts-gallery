import { db } from "./db.ts";
import { SOLAR, YEARS } from "./solar.ts";

const REGIONS = { Asia: ["China", "Japan"], Americas: ["United States", "Brazil"], Europe: ["Germany", "Spain", "Italy", "France"] };

// Safe to run again: it starts from empty tables. A region brings its countries, and a country its years.
await db.$transaction([db.output.deleteMany(), db.country.deleteMany(), db.region.deleteMany()]);
for (const [name, members] of Object.entries(REGIONS)) {
  const countries = SOLAR.filter((country) => members.includes(country.name));
  await db.region.create({ data: { name, countries: { create: countries.map((country) => ({ name: country.name, output: { create: YEARS.map((year, i) => ({ year, twh: country.twh[i] })) } })) } } });
}
console.log(`Saved ${await db.country.count()} countries`);
await db.$disconnect();
