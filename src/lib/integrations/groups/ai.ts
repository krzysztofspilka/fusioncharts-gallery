import { ADD } from "@/lib/integrations/groups/add";
import type { IntegrationGroup } from "@/lib/integrations/types";

export const AI: IntegrationGroup = {
  id: "ai",
  title: "AI",
  tint: "magenta",
  items: [
    {
      slug: "ai-sdk",
      name: "Vercel AI SDK",
      line: "Ask a question and get a chart",
      kind: "project",
      docs: "https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data",
      install: `${ADD} ai @ai-sdk/anthropic zod`,
      note: "The picture shows one of the project's sample answers. Add your own key and the model answers.",
      steps: ["The model picks the chart type, and which countries and years to show.", "It never writes a figure. The schema has no field for one, so every number comes from your data.", "The key stays on the server. Every question costs money, so limit who can ask before you publish the page."],
      files: ["app/api/chart/route.ts", "lib/chart-spec.ts", "lib/chart-from-spec.ts", "app/ask-for-chart.tsx", "lib/model.ts"],
    },
  ],
};
