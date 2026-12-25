import { Hono } from "hono";
import { stepsOf } from "./db.ts";

export const app = new Hono().get("/api/steps/:country", async (c) => c.json(await stepsOf(c.req.param("country"))));
