import { Hono } from "hono";
import { heat } from "./db.ts";

export const app = new Hono().get("/api/heat", async (c) => c.json(await heat(Number(c.req.query("since")) || 2014)));
