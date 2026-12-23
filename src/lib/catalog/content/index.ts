import { columnBarContent } from "@/lib/catalog/content/column-bar";
import { combinationContent } from "@/lib/catalog/content/combination";
import { customContent } from "@/lib/catalog/content/custom";
import { gaugesContent } from "@/lib/catalog/content/gauges";
import { interactiveContent } from "@/lib/catalog/content/interactive";
import { lineAreaContent } from "@/lib/catalog/content/line-area";
import { marketContent } from "@/lib/catalog/content/market";
import { pieDonutContent } from "@/lib/catalog/content/pie-donut";
import { projectContent } from "@/lib/catalog/content/project";
import { realtimeContent } from "@/lib/catalog/content/realtime";
import { relationshipContent } from "@/lib/catalog/content/relationship";
import { scrollContent } from "@/lib/catalog/content/scroll";
import { stockContent } from "@/lib/catalog/content/stock";
import { timeFinanceContent } from "@/lib/catalog/content/time-finance";
import { xyContent } from "@/lib/catalog/content/xy";
import { getChart } from "@/lib/catalog";
import type { ChartContent } from "@/lib/catalog/types";

const CONTENT: Record<string, ChartContent> = {
  ...columnBarContent,
  ...combinationContent,
  ...customContent,
  ...gaugesContent,
  ...interactiveContent,
  ...lineAreaContent,
  ...marketContent,
  ...pieDonutContent,
  ...projectContent,
  ...realtimeContent,
  ...relationshipContent,
  ...scrollContent,
  ...stockContent,
  ...timeFinanceContent,
  ...xyContent,
};

/** A demo's page copy. Demos drawn with another chart type end their About text by naming it. */
export function getContent(slug: string): ChartContent | undefined {
  const content = CONTENT[slug];
  const builtFrom = getChart(slug)?.builtFrom;
  return content && builtFrom ? { ...content, description: `${content.description} Built from: ${builtFrom}.` } : content;
}
