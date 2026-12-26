import { columnBar } from "@/lib/catalog/groups/column-bar";
import { combination } from "@/lib/catalog/groups/combination";
import { custom } from "@/lib/catalog/groups/custom";
import { gauges } from "@/lib/catalog/groups/gauges";
import { interactive } from "@/lib/catalog/groups/interactive";
import { lineArea } from "@/lib/catalog/groups/line-area";
import { market } from "@/lib/catalog/groups/market";
import { pieDonut } from "@/lib/catalog/groups/pie-donut";
import { project } from "@/lib/catalog/groups/project";
import { realtime } from "@/lib/catalog/groups/realtime";
import { relationship } from "@/lib/catalog/groups/relationship";
import { scroll } from "@/lib/catalog/groups/scroll";
import { stock } from "@/lib/catalog/groups/stock";
import { timeFinance } from "@/lib/catalog/groups/time-finance";
import { xy } from "@/lib/catalog/groups/xy";
import type { ChartGroup, ChartMeta } from "@/lib/catalog/types";
import { MAP_CHARTS } from "@/lib/catalog/map-charts";
import { apiReferenceUrl } from "@/lib/api-reference";
import { guideHref } from "@/lib/docs/guides";
import { docHref, DOCS_ROOT } from "@/lib/docs/outline";
import { ROUTES } from "@/lib/routes";

export type { ChartGroup, ChartMeta, Pack } from "@/lib/catalog/types";

/** Every custom demo carries the "custom" tag, so a search for it finds them all. */
const tagCustom = (group: ChartGroup): ChartGroup => ({
  ...group,
  items: group.items.map((c) => (c.custom && !c.tags.includes("custom") ? { ...c, tags: [...c.tags, "custom"] } : c)),
});

/** Sections in sidebar and overview order. Custom comes last, after every section of built-in chart types. */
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
  timeFinance,
  stock,
  market,
  project,
  custom,
]
  .map(tagCustom)
  // A section with no demos yet stays out of the sidebar, the overview and its filter chips.
  .filter((g) => g.items.length > 0);

/** The top-menu categories that list demos: Charts and Stock, each with its own overview page and sidebar. */
export type Category = "charts" | "stock";

export const CATEGORY_HOME: Record<Category, { label: string; href: string }> = {
  charts: { label: "Charts", href: ROUTES.charts },
  stock: { label: "Stock", href: ROUTES.stock },
};

export function groupsIn(category: Category): ChartGroup[] {
  return GROUPS.filter((g) => (g.category ?? "charts") === category);
}

export const CHARTS: ChartMeta[] = GROUPS.flatMap((g) => g.items);

/** Every chart by slug: the gallery's, and the map chart examples that open from the Maps page. */
const BY_SLUG = new Map([...CHARTS, ...MAP_CHARTS].map((c) => [c.slug, c]));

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

/** The category a demo is listed in; map chart examples and unknown slugs count as Charts. */
export function categoryOf(slug: string): Category {
  return groupOf(slug)?.category ?? "charts";
}

/** The demos before and after this one, within its own category. */
export function neighbors(slug: string): { prev?: ChartMeta; next?: ChartMeta } {
  const list = groupsIn(categoryOf(slug)).flatMap((g) => g.items);
  const i = list.findIndex((c) => c.slug === slug);
  if (i === -1) return {};
  return { prev: list[i - 1], next: list[i + 1] };
}

/** Where a chart's page is: map chart examples open from the Maps section, every other demo from its own category. */
export function chartHref(chart: Pick<ChartMeta, "slug">): string {
  if (MAP_CHARTS.some((m) => m.slug === chart.slug)) return `${ROUTES.mapExamples}/${chart.slug}`;
  return `${CATEGORY_HOME[categoryOf(chart.slug)].href}/${chart.slug}`;
}

export function related(slug: string, limit = 6): ChartMeta[] {
  const listed = getChart(slug)?.related;
  // Listed names may be map chart examples too; `chartHref` links them to the Maps page.
  if (listed) return listed.map((s) => BY_SLUG.get(s)).filter((c): c is ChartMeta => c !== undefined).slice(0, limit);
  const same = (groupOf(slug)?.items ?? []).filter((c) => c.slug !== slug);
  const rest = CHARTS.filter((c) => c.slug !== slug && !same.includes(c));
  return [...same, ...rest].slice(0, limit);
}

export function mapAlias(chart: ChartMeta): string | null {
  return chart.type.startsWith("maps/") ? chart.type.slice("maps/".length) : null;
}

/** Demos drawn with annotations link to the annotation docs, not to the scatter chart they are drawn on. */
const drawn = (chart: ChartMeta) => chart.custom && !chart.builtFrom;

const ANNOTATION_REFERENCE = "https://www.fusioncharts.com/dev/chart-guide/chart-configurations/annotations/annotation-references";
const ANNOTATION_GUIDE = "https://www.fusioncharts.com/dev/chart-guide/chart-configurations/annotations/introduction-to-annotations";

/** A demo's guide in this site's docs: the one on annotations for drawn demos, the chart type's own for the rest. */
export const docsHref = (chart: ChartMeta): string => (drawn(chart) ? docHref("customization", "annotations") : guideHref(chart.type)) ?? DOCS_ROOT;

/** The docs address for code people take away: the annotation guide for drawn demos, the general docs for the rest. */
export function docsUrl(chart: ChartMeta, fallback: string): string {
  return drawn(chart) ? ANNOTATION_GUIDE : fallback;
}

/** The API reference for code people take away: the annotation reference for drawn demos, the chart type's attributes for the rest. */
export function apiUrl(chart: ChartMeta): string {
  return drawn(chart) ? ANNOTATION_REFERENCE : apiReferenceUrl(chart.type);
}
