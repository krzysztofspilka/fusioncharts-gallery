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
      note: "This demo does not call a model, so the answers are samples. In a real project, the model answers.",
      steps: ["The model selects the chart type. The model also selects the countries and years to show.", "The model never writes a figure. The schema has no field for one, so every number comes from the application data.", "The API key stays on the server. Every question has a cost, so limit access before the page is published."],
      files: ["app/api/chart/route.ts", "lib/chart-spec.ts", "lib/chart-from-spec.ts", "app/ask-for-chart.tsx", "lib/model.ts"],
    },
  ],
};
