import { join } from "node:path";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "./generated/client.ts";

export const db = new PrismaClient({ adapter: new PrismaLibSql({ url: `file:${join(import.meta.dirname, "../solar.db")}` }) });

/** Each region with its countries and their years, in one question and with full types. */
export const regionsSince = (year: number) =>
  db.region.findMany({
    orderBy: { id: "asc" },
    select: {
      name: true,
      countries: {
        orderBy: { id: "asc" },
        select: { name: true, output: { where: { year: { gte: year } }, orderBy: { year: "asc" }, select: { year: true, twh: true } } },
      },
    },
  });

export type Regions = Awaited<ReturnType<typeof regionsSince>>;
