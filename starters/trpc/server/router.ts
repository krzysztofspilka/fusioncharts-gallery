import { initTRPC } from "@trpc/server";
import { z } from "zod";
import { SOLAR, YEARS } from "./solar.ts";

const t = initTRPC.create();
const year = z.literal(YEARS);

export const router = t.router({
  years: t.procedure.query(() => YEARS),
  /** What each country made in two years. The input is checked before the code runs. */
  compare: t.procedure.input(z.object({ before: year, after: year })).query(({ input }) => {
    const [before, after] = [YEARS.indexOf(input.before), YEARS.indexOf(input.after)];
    return SOLAR.map(({ name, twh }) => ({ name, before: twh[before], after: twh[after] }));
  }),
});

/** The page imports this type, and nothing else from the server. */
export type Router = typeof router;
