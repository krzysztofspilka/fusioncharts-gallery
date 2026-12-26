import { ROUTES } from "@/lib/routes";

/** The AI Builder's page and its prompt, which Home has too. The answers are in lib/ask. */
export const BUILDER = {
  path: ROUTES.aiBuilder,
  title: "AI Builder",
  description: "Describe a chart or paste your data, and get a live FusionCharts chart with its code for your framework.",
  /** What the empty prompt shows, and sends. It has published figures behind it, in lib/ask/known.ts, and so do the requests to try. */
  example: "Visualize AI spending vs. computing power by 2035",
  tries: ["G20 GDP by country", "SpaceX customer map"],
} as const;
