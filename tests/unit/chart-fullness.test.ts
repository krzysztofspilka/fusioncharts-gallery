import { beforeAll, describe, expect, it } from "vitest";
import { buildDemo, loadAllBuilders } from "@/lib/builders";
import { MOST_DOTS } from "@/lib/builders/dots";
import { CHARTS, categoryOf } from "@/lib/catalog";

/** Charts look thin with three or four bars, and a line with few points looks empty without dots on its values. */
type Raw = Record<string, unknown>;
const demo = (slug: string) => buildDemo(slug, "light")!.config;
const isMark = (item: Raw) => !("vline" in item) && !("vLine" in item);
/** How many bars, or groups of bars, stand along the axis. */
function bars(source: Raw): number {
  const names = (source.categories as { category: Raw[] }[] | undefined)?.[0]?.category ?? (source.data as Raw[] | undefined) ?? [];
  return names.filter(isMark).length;
}

describe("chart demos", () => {
  beforeAll(loadAllBuilders);

  it("show at least five bars in every bar and column chart", () => {
    const thin = CHARTS.filter((chart) => categoryOf(chart.slug) === "charts").flatMap(({ slug }) => {
      const { type, dataSource } = demo(slug);
      // A spark chart, a live one and a table of dates keep their data elsewhere.
      if (!/column|bar|marimekko|waterfall|pareto|combi/.test(type) || /spark|realtime|timeseries/.test(type)) return [];
      const count = bars(dataSource);
      return count < 5 ? [`${slug}: ${count}`] : [];
    });
    expect(thin).toEqual([]);
  });

  it("put a dot on each value of a line that has few of them", () => {
    for (const slug of ["multi-series-line", "line-chart", "combination-chart", "stacked-grouped-column-line"]) {
      const chart = demo(slug).dataSource.chart as Raw;
      expect(chart, slug).toMatchObject({ drawAnchors: "1", anchorAlpha: "100" });
    }
    // Over stacked areas only the line has them.
    const sets = demo("stacked-area-line-dual-axis").dataSource.dataset as Raw[];
    expect(sets.map((set) => set.anchorAlpha)).toEqual([undefined, undefined, undefined, "100"]);
  });

  it("leave the dots of a long line to the pointer", () => {
    for (const slug of ["zoom-line", "realtime-line", "scroll-combination"]) {
      const { dataSource } = demo(slug);
      expect((dataSource.chart as Raw).anchorAlpha, slug).toBeUndefined();
    }
    expect(MOST_DOTS).toBe(16);
  });
});
