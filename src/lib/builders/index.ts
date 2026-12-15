import { getChart, type ChartMeta } from "@/lib/catalog";
import { datasets } from "@/lib/data";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { cartesianBuilders } from "@/lib/builders/cartesian";
import { combinationBuilders } from "@/lib/builders/combination";
import { distributionBuilders } from "@/lib/builders/distribution";
import { gaugeBuilders, realtimeVariant } from "@/lib/builders/gauges";
import { mapBuilder } from "@/lib/builders/maps";
import { relationshipBuilders } from "@/lib/builders/relationship";
import { timeBuilders } from "@/lib/builders/time";
import { variantBuilders } from "@/lib/builders/variants";
import type { Builder, ChartConfig, DataTable, Demo } from "@/lib/builders/shared";

export type { ChartConfig, DataTable, Demo, TimeSeriesData } from "@/lib/builders/shared";

const BY_TYPE: Record<string, Builder> = {
  ...cartesianBuilders,
  ...combinationBuilders,
  ...distributionBuilders,
  ...relationshipBuilders,
  ...gaugeBuilders,
  ...timeBuilders,
};

export function builderFor(meta: ChartMeta): Builder | undefined {
  if (meta.type.startsWith("maps/")) return mapBuilder;
  if (meta.variant === "realtime") return realtimeVariant(BY_TYPE[meta.type]);
  if (meta.variant && variantBuilders[meta.variant]) return variantBuilders[meta.variant];
  return BY_TYPE[meta.type];
}

export function buildDemo(slug: string, mode: ChartMode, seed = 0): Demo | null {
  const meta = getChart(slug);
  const builder = meta && builderFor(meta);
  if (!meta || !builder) return null;
  return builder({ meta, mode, skin: chartSkin(mode), d: datasets(seed) });
}

export function buildChart(slug: string, mode: ChartMode, seed = 0): ChartConfig | null {
  return buildDemo(slug, mode, seed)?.config ?? null;
}

export function dataSummary(slug: string, seed = 0): DataTable | null {
  return buildDemo(slug, "light", seed)?.table ?? null;
}
