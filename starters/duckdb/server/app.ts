import { Hono } from "hono";
import { byMonth } from "./db.ts";

export const app = new Hono().get("/api/days", async (c) => c.json(await byMonth(Number(c.req.query("since")) || 1970)));
