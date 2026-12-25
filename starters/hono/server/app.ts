import { Hono } from "hono";
import { validator } from "hono/validator";
import { SOLAR, YEARS } from "./solar.ts";

export const app = new Hono().get(
  "/api/solar",
  // Every request is checked here, so the code below only meets years that exist.
  validator("query", ({ from }, c) => {
    if (typeof from !== "string" || !YEARS.includes(Number(from))) return c.json({ message: "There is no data for that year" }, 400);
    return { from };
  }),
  (c) => {
    const start = YEARS.indexOf(Number(c.req.valid("query").from));
    return c.json({ years: YEARS.slice(start), countries: SOLAR.map(({ name, twh }) => ({ name, twh: twh.slice(start) })) }, 200);
  },
);

/** The page builds its client from this type. */
export type App = typeof app;
