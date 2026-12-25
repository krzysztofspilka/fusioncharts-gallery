import { chart, mix, surface, table, type BuildContext, type Builder } from "@/lib/builders/shared";
import { blankAxes, json, list, seeded } from "@/lib/builders/creative-shared";
import { MAP_ENTITIES } from "@/lib/map-entities";
import { hoverFill, mapHover, rangeColor } from "@/lib/map-hover";
import { cited, copyAttrs } from "@/lib/real-data";
import type { RealCopy } from "@/lib/real-data/types";
import { CUSTOM_RELATIONS } from "@/lib/real-data/custom-relations";

/* Map chart examples */

/** A theme colour at full strength on the light page, held back on the dark one so labels on it stay readable. */
const strong = (ctx: BuildContext, color: string) => (ctx.mode === "dark" ? mix(surface(ctx.mode), color, 0.75) : color);

/** Plot size in pixels in the frame at full size: tiles are sized in pixels, while positions are in percent of the plot. */
const HEX_PLOT = { width: 546, height: 368 };

/** Six-sided Drag Node tiles on an offset grid: neighbours across are √3 radii apart, rows are 1.5 radii apart. */
export const honeycomb: Builder = (ctx) => {
  const set = CUSTOM_RELATIONS["honeycomb-tile-map"];
  const states = set.data.states.map((s) => ({ ...s }));
  const bins = set.data.bins.map((b) => ({ ...b }));
  const copy: RealCopy = set.copy;
  const unit = copy.suffix ?? "";
  // The measure each tile shows, named in its tooltip and the data summary.
  const measure = copy.category ?? "Value";
  // One palette colour per group, softened a little so the dark tile labels stay readable on every one.
  const colors = bins.map((_, k) => mix(surface(ctx.mode), strong(ctx, ctx.palette[k % ctx.palette.length]), 0.8));
  const rows = Math.max(...states.map((s) => s.row)) + 1;
  // Tiles as large as the plot's height allows, up to 44 pixels.
  const r = Math.min(44, Math.floor(HEX_PLOT.height / ((rows - 1) * 1.5 + 2.2)));
  const cells = states.map((s) => ({ col: s.col + (s.row % 2) / 2, row: s.row }));
  const left = Math.min(...cells.map((c) => c.col));
  const right = Math.max(...cells.map((c) => c.col));
  const tiles = states.map((s, i) => ({
    id: s.id,
    name: s.name,
    x: (50 + ((cells[i].col - (left + right) / 2) * Math.sqrt(3) * r * 100) / HEX_PLOT.width).toFixed(2),
    y: (50 - ((cells[i].row - (rows - 1) / 2) * 1.5 * r * 100) / HEX_PLOT.height).toFixed(2),
    value: s.value,
    bin: bins.findIndex((b) => s.value < b.max),
  }));
  const tile = { shape: "polygon", numSides: "6", radius: String(r - 2) };
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          ...blankAxes,
          ...copyAttrs(set.copy),
          xAxisMinValue: "0",
          xAxisMaxValue: "100",
          yAxisMinValue: "0",
          yAxisMaxValue: "100",
          viewMode: "1",
          showFormBtn: "0",
          is3D: "0",
          showLegend: "1",
          baseFontSize: "12",
          plotBorderAlpha: "0",
          // Lifts the legend clear of the corner where FusionCharts prints its trial notice.
          chartBottomMargin: "26",
        }),
        dataset: bins.map((b, k) => ({
          seriesname: b.name,
          color: colors[k],
          data: tiles
            .filter((t) => t.bin === k)
            .map((t) => ({ id: t.id, x: t.x, y: t.y, ...tile, label: `${t.id} ${t.value}${unit}`, toolText: `<b>${t.name}</b><br/>${measure}: ${t.value}${unit}` })),
        })),
      },
      code: {
        before: [
          "const states = [",
          ...states.map((s) => `  { id: ${json(s.id)}, name: ${json(s.name)}, row: ${s.row}, col: ${s.col}, value: ${s.value} },`),
          "];",
          "const bins = [",
          ...bins.map((b) => `  { name: ${json(b.name)}, max: ${b.max} },`),
          "];",
          `const colors = ${list(colors)};`,
          `const plot = ${json(HEX_PLOT).replace(/"(\w+)":/g, "$1: ").replace(/,/g, ", ")};`,
          `const r = ${r};`,
          `const tile = ${json(tile)};`,
          "const rows = Math.max(...states.map((s) => s.row)) + 1;",
          "const cells = states.map((s) => ({ col: s.col + (s.row % 2) / 2, row: s.row }));",
          "const left = Math.min(...cells.map((c) => c.col));",
          "const right = Math.max(...cells.map((c) => c.col));",
          "const tiles = states.map((s, i) => ({",
          "  id: s.id,",
          "  name: s.name,",
          "  x: (50 + ((cells[i].col - (left + right) / 2) * Math.sqrt(3) * r * 100) / plot.width).toFixed(2),",
          "  y: (50 - ((cells[i].row - (rows - 1) / 2) * 1.5 * r * 100) / plot.height).toFixed(2),",
          "  value: s.value,",
          "  bin: bins.findIndex((b) => s.value < b.max),",
          "}));",
        ].join("\n"),
        fields: {
          dataset: [
            "bins.map((b, k) => ({",
            "    seriesname: b.name,",
            "    color: colors[k],",
            "    data: tiles",
            "      .filter((t) => t.bin === k)",
            `      .map((t) => ({ id: t.id, x: t.x, y: t.y, ...tile, label: \`\${t.id} \${t.value}${unit}\`, toolText: \`<b>\${t.name}</b><br/>${measure}: \${t.value}${unit}\` })),`,
            "  }))",
          ].join("\n"),
        },
      },
    },
    table: table(
      `${set.copy.caption}, earliest first.`,
      ["Country", "Code", measure],
      [...tiles].sort((a, b) => a.value - b.value || a.name.localeCompare(b.name)).map((t) => [t.name, t.id, `${t.value}${unit}`]),
    ),
    ...cited(set),
  };
};

const WEST = "WA OR CA NV ID MT WY UT CO AZ NM AK HI".split(" ");
const SOUTH = "TX OK AR LA MS AL TN KY GA FL SC NC VA WV MD DE DC".split(" ");
const MIDWEST = "ND SD NE KS MN IA MO WI IL IN MI OH".split(" ");

/** Year-on-year change in median rent by state: a regional trend plus noise, so neighbours tend to agree. */
function rentChange(ctx: BuildContext) {
  const rand = seeded(ctx, 211);
  return MAP_ENTITIES.usa.map(([id, name]) => {
    const base = WEST.includes(id) ? 2.8 : SOUTH.includes(id) ? 1.6 : MIDWEST.includes(id) ? -1.2 : -2.6;
    return { id, name, change: Math.round((base + (rand() - 0.5) * 6) * 10) / 10 };
  });
}

/** A gradient colour range with a neutral stop at zero, so falls and rises read as two directions from the same middle. */
export const diverging: Builder = (ctx) => {
  const states = rentChange(ctx);
  const falling = strong(ctx, ctx.palette[2]);
  const rising = strong(ctx, ctx.palette[3]);
  const neutral = mix(surface(ctx.mode), ctx.ink.subtext, ctx.mode === "dark" ? 0.28 : 0.12);
  const colorRange = {
    gradient: "1",
    minValue: "-8",
    code: falling,
    startLabel: "Falling",
    endLabel: "Rising",
    color: [
      { maxValue: "0", code: neutral, displayValue: "No change" },
      { maxValue: "8", code: rising },
    ],
  };
  // Each state's own colour on hover, a little lifted or deepened, so the hover never hides which way it moved.
  const ramp = { gradient: "1", minvalue: "-8", code: falling, color: [{ maxvalue: "0", code: neutral }, { maxvalue: "8", code: rising }] };
  const hover = (change: number) => hoverFill(rangeColor(change, ramp), ctx.mode).fillHoverColor ?? neutral;
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, {
          numberSuffix: "%",
          entityBorderColor: surface(ctx.mode),
          entityBorderThickness: "0.8",
          nullEntityColor: neutral,
          showLabels: "1",
          useSNameInLabels: "1",
          labelFontSize: "10",
          ...mapHover(ctx.mode),
          showLegend: "1",
          legendPosition: "bottom",
        }),
        colorRange,
        data: states.map((s) => ({
          id: s.id,
          value: String(s.change),
          fillHoverColor: hover(s.change),
          toolText: `<b>${s.name}</b><br/>Rent ${s.change >= 0 ? "up" : "down"} ${Math.abs(s.change)}% on last year`,
        })),
      },
      code: {
        before: [
          "const states = [",
          ...states.map((s) => `  { id: ${json(s.id)}, name: ${json(s.name)}, change: ${s.change}, hover: ${json(hover(s.change))} },`),
          "];",
        ].join("\n"),
        fields: {
          data: 'states.map((s) => ({ id: s.id, value: String(s.change), fillHoverColor: s.hover, toolText: `<b>${s.name}</b><br/>Rent ${s.change >= 0 ? "up" : "down"} ${Math.abs(s.change)}% on last year` }))',
        },
      },
    },
    table: table(
      "Change in median rent on last year, by state.",
      ["State", "Change"],
      [...states].sort((a, b) => b.change - a.change).map((s) => [s.name, `${s.change > 0 ? "+" : ""}${s.change}%`]),
    ),
    // The states are real and the rents are not, so the line under the chart says so.
    source: "Simulated data: sample rent changes by state",
  };
};
