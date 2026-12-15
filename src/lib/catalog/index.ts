import { columnBar } from "@/lib/catalog/groups/column-bar";
import { combination } from "@/lib/catalog/groups/combination";
import { gauges } from "@/lib/catalog/groups/gauges";
import { interactive } from "@/lib/catalog/groups/interactive";
import { lineArea } from "@/lib/catalog/groups/line-area";
import { maps } from "@/lib/catalog/groups/maps";
import { pieDonut } from "@/lib/catalog/groups/pie-donut";
import { project } from "@/lib/catalog/groups/project";
import { realtime } from "@/lib/catalog/groups/realtime";
import { relationship } from "@/lib/catalog/groups/relationship";
import { scroll } from "@/lib/catalog/groups/scroll";
import { timeFinance } from "@/lib/catalog/groups/time-finance";
import { xy } from "@/lib/catalog/groups/xy";
import type { ChartGroup, ChartMeta } from "@/lib/catalog/types";

export type { BestFor, ChartContent, ChartGroup, ChartMeta, Pack } from "@/lib/catalog/types";

export const GROUPS: ChartGroup[] = [
  columnBar,
  lineArea,
  combination,
  scroll,
  pieDonut,
  xy,
  relationship,
  gauges,
  realtime,
  interactive,
  maps,
  timeFinance,
  project,
];

export const CHARTS: ChartMeta[] = GROUPS.flatMap((g) => g.items);

const BY_SLUG = new Map(CHARTS.map((c) => [c.slug, c]));

export function getChart(slug: string): ChartMeta | undefined {
  return BY_SLUG.get(slug);
}

export function matchesQuery(chart: ChartMeta, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    chart.title.toLowerCase().includes(q) ||
    chart.type.toLowerCase().includes(q) ||
    chart.tags.some((t) => t.toLowerCase().includes(q))
  );
}

export function groupOf(slug: string): ChartGroup | undefined {
  return GROUPS.find((g) => g.items.some((c) => c.slug === slug));
}

export function neighbors(slug: string): { prev?: ChartMeta; next?: ChartMeta } {
  const i = CHARTS.findIndex((c) => c.slug === slug);
  if (i === -1) return {};
  return { prev: CHARTS[i - 1], next: CHARTS[i + 1] };
}

export function related(slug: string, limit = 6): ChartMeta[] {
  const same = (groupOf(slug)?.items ?? []).filter((c) => c.slug !== slug);
  const rest = CHARTS.filter((c) => c.slug !== slug && !same.includes(c));
  return [...same, ...rest].slice(0, limit);
}

export function mapAlias(chart: ChartMeta): string | null {
  return chart.type.startsWith("maps/") ? chart.type.slice("maps/".length) : null;
}

export function apiUrl(chart: ChartMeta): string {
  const alias = mapAlias(chart);
  return alias
    ? "https://www.fusioncharts.com/dev/maps/fusionmaps-attributes"
    : `https://www.fusioncharts.com/dev/chart-attributes/${chart.type}`;
}
