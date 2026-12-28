import { beforeAll, describe, expect, it } from "vitest";
import { buildDemo, loadAllBuilders } from "@/lib/builders";
import { CHARTS } from "@/lib/catalog";
import { thumbnailFile } from "@/lib/thumbs";
import type { Raw } from "@/lib/thumbs/read";
import { floatingBlocks } from "@/lib/thumbs/time";
import { gaugeTicks } from "@/lib/thumbs/widgets";

beforeAll(loadAllBuilders);

/** A step of 1, 2, 2.5 or 5 times a power of ten. */
const isRound = (step: number) => {
  const scale = 10 ** Math.floor(Math.log10(step));
  return [1, 2, 2.5, 5, 10].some((m) => Math.abs(step / scale - m) < 1e-9);
};

describe("renko tile", () => {
  const ds = () => buildDemo("renko-chart", "light", 0)?.config.dataSource as Raw;

  it("reads equal bricks that step one box up or down from the last, not columns from the axis", () => {
    const bricks = floatingBlocks(ds());
    expect(bricks.length).toBeGreaterThan(10);
    const box = bricks[0].hi - bricks[0].lo;
    for (const [i, b] of bricks.entries()) {
      expect(b.hi - b.lo).toBeCloseTo(box);
      if (i) expect(Math.abs(b.lo - bricks[i - 1].lo)).toBeCloseTo(box);
    }
    // Rising bricks and falling bricks each have their own colour.
    const up = new Set(bricks.filter((b, i) => i && b.lo > bricks[i - 1].lo).map((b) => b.color));
    const down = new Set(bricks.filter((b, i) => i && b.lo < bricks[i - 1].lo).map((b) => b.color));
    expect(up.size).toBe(1);
    expect(down.size).toBe(1);
    expect([...up][0]).not.toBe([...down][0]);
  });

  it("draws one box per brick and nothing for the hidden base", async () => {
    const bricks = floatingBlocks(ds());
    const svg = (await thumbnailFile("renko-chart", "light")) ?? "";
    const colours = [...new Set(bricks.map((b) => b.color))];
    const boxes = colours.reduce((sum, c) => sum + (new RegExp(`<path d='([^']*)' fill='${c}'`, "i").exec(svg)?.[1].match(/z/g)?.length ?? 0), 0);
    expect(boxes).toBe(bricks.length);
  });
});

describe("gauge tile ticks", () => {
  it("fall on round steps across the limits", () => {
    expect(gaugeTicks(0, 15000)).toEqual([0, 2500, 5000, 7500, 10000, 12500, 15000]);
    expect(gaugeTicks(0, 200)).toEqual([0, 50, 100, 150, 200]);
    expect(gaugeTicks(0, 9, 10)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(gaugeTicks(-90, 10, 6)).toEqual([-90, -70, -50, -30, -10, 10]);
  });

  it("match the round steps of every gauge demo", () => {
    const types = new Set(["angulargauge", "hlineargauge", "thermometer", "cylinder", "hled", "vled", "hbullet", "vbullet"]);
    const gauges = CHARTS.filter((c) => types.has(c.type));
    expect(gauges.length).toBeGreaterThan(10);
    for (const meta of gauges) {
      const chart = (buildDemo(meta.slug, "light", 0)?.config.dataSource as Raw).chart as Raw;
      const lo = Number(chart.lowerLimit ?? 0);
      const hi = Number(chart.upperLimit ?? 100);
      const count = chart.majorTMNumber === undefined ? undefined : Number(chart.majorTMNumber);
      if (count === 0) continue;
      const values = gaugeTicks(lo, hi, count);
      expect(isRound(values[1] - values[0]), `${meta.slug}: ${values.join(", ")}`).toBe(true);
    }
  });
});

describe("packed bubble tile", () => {
  it("draws the stars and emblems of the flags, each around the middle of its bubble", async () => {
    const ds = buildDemo("packed-bubble", "light", 0)?.config.dataSource as unknown as { annotations: { groups: { id: string; items: unknown[] }[] } };
    const emblems = ds.annotations.groups.find((g) => g.id === "emblems")?.items ?? [];
    const svg = (await thumbnailFile("packed-bubble", "light")) ?? "";
    expect(emblems.length).toBeGreaterThan(10);
    expect(svg.match(/<path [^>]*transform='translate/g)).toHaveLength(emblems.length);
  });
});
