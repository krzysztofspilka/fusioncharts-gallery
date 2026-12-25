import { Hono } from "hono";
import { regionsSince } from "./db.ts";

export const app = new Hono().get("/api/regions", async (c) => c.json(await regionsSince(Number(c.req.query("since")) || 2014)));
