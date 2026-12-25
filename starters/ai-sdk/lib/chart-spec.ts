import { z } from "zod";
import { SOLAR, YEARS } from "./solar";

export const MAX_QUESTION = 200;

export const question = z.object({ question: z.string().trim().min(1).max(MAX_QUESTION) });

/** The title is the only free text. It may name a year in the data, and no other number. */
const namesOnlyYears = (title: string) => (title.match(/\d+/g) ?? []).every((number) => YEARS.includes(Number(number)));

/** All that the model decides. There is no field for a figure, so it cannot make one up. */
const chartSpec = z.object({
  type: z.enum(["mscolumn2d", "stackedcolumn2d", "msline"]).describe("Columns compare. Stacked columns show a total. Lines show change over the years."),
  title: z.string().min(1).max(80).refine(namesOnlyYears, "No figures in the title"),
  countries: z.array(z.enum(SOLAR.map(({ name }) => name))).min(1),
  years: z.array(z.literal(YEARS)).min(1),
});

export type ChartSpec = z.infer<typeof chartSpec>;

export const answer = z.object({
  chart: chartSpec.nullable().describe("Null when these countries and years cannot answer the question"),
});
