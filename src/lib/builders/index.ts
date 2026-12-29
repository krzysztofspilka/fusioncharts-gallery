import { getChart, type ChartMeta } from "@/lib/catalog";
import { datasets } from "@/lib/data";
import { gallerySkin, novaTokens, type ChartMode } from "@/lib/skins";
import { cartesianBuilders, cartesianVariants } from "@/lib/builders/cartesian";
import { combinationBuilders, combinationVariants } from "@/lib/builders/combination";
import { withDots } from "@/lib/builders/dots";
import { distributionBuilders, distributionVariants } from "@/lib/builders/distribution";
import { gaugeBuilders, gaugeVariants, realtimeVariant } from "@/lib/builders/gauges";
import { mapVariants } from "@/lib/builders/maps";
import { relationshipBuilders, relationshipVariants } from "@/lib/builders/relationship";
import { timeBuilders, timeVariants } from "@/lib/builders/time";
import { variantBuilders } from "@/lib/builders/variants";
import type { Builder, ChartConfig, DataTable, Demo } from "@/lib/builders/shared";

export type { ChartConfig, DataTable, Demo } from "@/lib/builders/shared";

const BY_TYPE: Record<string, Builder> = {
  ...cartesianBuilders,
  ...combinationBuilders,
  ...distributionBuilders,
  ...relationshipBuilders,
  ...gaugeBuilders,
  ...timeBuilders,
};

/** Variant builders that live with their chart family. */
const VARIANTS: Record<string, Builder> = {
  ...cartesianVariants,
  ...combinationVariants,
  ...distributionVariants,
  ...gaugeVariants,
  ...mapVariants,
  ...relationshipVariants,
  ...timeVariants,
};

/** Builder modules that load when a demo of theirs opens, so their data stays out of the main bundle. */
const FAMILIES: Record<NonNullable<ChartMeta["family"]>, () => Promise<{ variants: Record<string, Builder> }>> = {
  stock: () => import("@/lib/builders/stock"),
  creative: () => import("@/lib/builders/creative"),
  globe: () => import("@/lib/builders/globe"),
  hierarchy: () => import("@/lib/builders/hierarchy"),
  voronoi: () => import("@/lib/builders/voronoi"),
  shapes: () => import("@/lib/builders/shapes"),
  market: () => import("@/lib/builders/market"),
  heatmaps: () => import("@/lib/builders/heatmap-advanced"),
  pictorial: () => import("@/lib/builders/pictorial"),
};

const loaded = new Set<string>();
const loading = new Map<string, Promise<void>>();

/** True once the demo's builder can run, which is always the case outside the lazy families. */
export function buildersReady(meta: ChartMeta | undefined): boolean {
  return !meta?.family || loaded.has(meta.family);
}

/**
 * Loads the builder module of a lazy family; resolves at once for every other demo. A load that fails is forgotten,
 * so the next call tries again.
 */
export function ensureBuilders(meta: ChartMeta | undefined): Promise<void> {
  const family = meta?.family;
  if (!family || loaded.has(family)) return Promise.resolve();
  let pending = loading.get(family);
  if (!pending) {
    pending = FAMILIES[family]().then(
      (mod) => {
        Object.assign(VARIANTS, mod.variants);
        loaded.add(family);
      },
      (error: unknown) => {
        loading.delete(family);
        throw error;
      },
    );
    loading.set(family, pending);
  }
  return pending;
}

/** Loads every lazy family: for server code such as the gallery thumbnails, and for tests. */
export async function loadAllBuilders(): Promise<void> {
  await Promise.all((Object.keys(FAMILIES) as NonNullable<ChartMeta["family"]>[]).map((family) => ensureBuilders({ family } as ChartMeta)));
}

function builderFor(meta: ChartMeta): Builder | undefined {
  // A lazy demo has no builder until its family loads; the base type's builder would draw a different chart meanwhile.
  if (!buildersReady(meta)) return undefined;
  if (meta.variant === "realtime") return realtimeVariant(BY_TYPE[meta.type]);
  const variant = meta.variant && (variantBuilders[meta.variant] ?? VARIANTS[meta.variant]);
  if (variant) return variant;
  // A lazy demo without its own builder is not built yet: say so, rather than draw the base type's demo in its place.
  if (meta.family) return undefined;
  return BY_TYPE[meta.type];
}

/** Single-series types the nova theme paints in one colour; the gallery gives each category its own. */
const ONE_COLOUR = new Set(["column2d", "column3d", "bar2d", "bar3d", "pareto2d", "pareto3d"]);

/**
 * The last few builds, so the chart, its data summary and its code share one: a demo such as Half a Million Points
 * works out 500,000 rows, and building it twice for one page doubles the memory it needs.
 */
const recent = new Map<string, Demo>();

export function buildDemo(slug: string, mode: ChartMode, seed = 0): Demo | null {
  const key = `${slug}|${mode}|${seed}`;
  const hit = recent.get(key);
  if (hit) return hit;
  const demo = buildFresh(slug, mode, seed);
  if (demo) {
    recent.set(key, demo);
    if (recent.size > 4) recent.delete(recent.keys().next().value!);
  }
  return demo;
}

function buildFresh(slug: string, mode: ChartMode, seed: number): Demo | null {
  const meta = getChart(slug);
  const builder = meta && builderFor(meta);
  if (!meta || !builder) return null;
  const { palette, tone, ink } = novaTokens(mode);
  const skin = ONE_COLOUR.has(meta.type) ? { ...gallerySkin(mode), paletteColors: palette.join(",") } : gallerySkin(mode);
  const demo = builder({ meta, mode, skin, d: datasets(seed), palette, tone, ink });
  return { ...demo, config: withDots(demo.config) };
}

export function buildChart(slug: string, mode: ChartMode, seed = 0): ChartConfig | null {
  return buildDemo(slug, mode, seed)?.config ?? null;
}

export function dataSummary(slug: string, seed = 0): DataTable | null {
  return buildDemo(slug, "light", seed)?.table ?? null;
}
