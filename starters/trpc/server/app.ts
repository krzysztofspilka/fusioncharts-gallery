import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { Hono } from "hono";
import { router } from "./router.ts";

export const app = new Hono().all("/api/trpc/*", (c) => fetchRequestHandler({ endpoint: "/api/trpc", req: c.req.raw, router }));
