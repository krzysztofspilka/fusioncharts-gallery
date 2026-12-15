import { columnBarContent } from "@/lib/catalog/content/column-bar";
import { combinationContent } from "@/lib/catalog/content/combination";
import { gaugesContent } from "@/lib/catalog/content/gauges";
import { interactiveContent } from "@/lib/catalog/content/interactive";
import { lineAreaContent } from "@/lib/catalog/content/line-area";
import { mapsContent } from "@/lib/catalog/content/maps";
import { pieDonutContent } from "@/lib/catalog/content/pie-donut";
import { projectContent } from "@/lib/catalog/content/project";
import { realtimeContent } from "@/lib/catalog/content/realtime";
import { relationshipContent } from "@/lib/catalog/content/relationship";
import { scrollContent } from "@/lib/catalog/content/scroll";
import { timeFinanceContent } from "@/lib/catalog/content/time-finance";
import { xyContent } from "@/lib/catalog/content/xy";
import type { ChartContent } from "@/lib/catalog/types";

const CONTENT: Record<string, ChartContent> = {
  ...columnBarContent,
  ...combinationContent,
  ...gaugesContent,
  ...interactiveContent,
  ...lineAreaContent,
  ...mapsContent,
  ...pieDonutContent,
  ...projectContent,
  ...realtimeContent,
  ...relationshipContent,
  ...scrollContent,
  ...timeFinanceContent,
  ...xyContent,
};

export function getContent(slug: string): ChartContent | undefined {
  return CONTENT[slug];
}
