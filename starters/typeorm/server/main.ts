import "reflect-metadata";
import { join } from "node:path";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { app } from "./app.ts";
import { db } from "./db.ts";

await db.initialize();

// After `pnpm build`, the same server hands out the page as well.
app.use("*", serveStatic({ root: join(import.meta.dirname, "../web/dist") }));

serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3001) }, ({ port }) => console.log(`Listening on http://localhost:${port}`));
