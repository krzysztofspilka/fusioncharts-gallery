import { DASH_CHART_TEXT, fmtInt } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  AREAS,
  CARRIERS,
  clock,
  HEAT_MAX,
  hourLabel,
  MODES,
  planOut,
  SLOT_WEIGHTS,
  SLOTS,
  trendHours,
  waveName,
  ZONES,
  type Projection,
  type Tone,
  type WhState,
} from "@/components/dashboards/WarehouseFlow.sim";

const TONES: Record<ChartMode, Record<Tone, string>> = {
  dark: { ok: "#3dd68c", warn: "#f5a623", bad: "#ff5d6c" },
  light: { ok: "#1fae6a", warn: "#e08e0b", bad: "#e5384c" },
};

const tone = (mode: ChartMode, t: Tone) => TONES[mode][t];

export const SERIES = {
  recv: { dark: "#8a6cff", light: "#6d4bff" },
  pick: { dark: "#28d9c5", light: "#0fb5a4" },
  ship: { dark: "#5b8def", light: "#3f6fd8" },
  packed: { dark: "#b39dff", light: "#9b85ff" },
  open: { dark: "#3a4050", light: "#d3d8e3" },
  plan: { dark: "#868ea1", light: "#8990a2" },
  ink: { dark: "#e8ebf2", light: "#14161d" },
  storage: { dark: "#5b8def", light: "#5b8def" },
  carrier: { dark: "#7d8597", light: "#6b7286" },
} as const;

const NEUTRAL = {
  dark: { calm: "#232836", busy: "#4b3fa0" },
  light: { calm: "#eceff5", busy: "#c8bdff" },
};

const HEAT_ALARM = {
  dark: { warn: "#b8740a", bad: "#c8303f" },
  light: { warn: "#f2bd5e", bad: "#f0909a" },
};

export const HEAT_BANDS = [
  { min: 0, max: 75, label: "Light", key: "calm" },
  { min: 75, max: 100, label: "Busy", key: "busy" },
  { min: 100, max: 115, label: "Overloaded", key: "warn" },
  { min: 115, max: 201, label: "Critical", key: "bad" },
] as const;

export function heatColor(mode: ChartMode, key: (typeof HEAT_BANDS)[number]["key"]): string {
  if (key === "warn" || key === "bad") return HEAT_ALARM[mode][key];
  return NEUTRAL[mode][key];
}

const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");
const quiet = {
  ...DASH_CHART_TEXT,
  animation: "0",
  showLegend: "0",
};

export function nodeTones(s: WhState, proj: Projection[], d2sTone: Tone | null, yardTone: Tone | null, stagingTone: Tone | null): Record<string, Tone> {
  const out: Record<string, Tone> = {};
  const worse = (name: string, t: Tone | null) => {
    if (!t || t === "ok") return;
    if (out[name] === "bad") return;
    out[name] = t;
  };
  worse("Inbound doors", yardTone);
  worse("Receiving", d2sTone);
  worse("Putaway", stagingTone);
  proj.forEach((p) => {
    const w = s.waves.find((x) => x.k === p.k);
    if (!w || p.done || p.tone === "ok") return;
    worse(CARRIERS[w.carrier].name, p.tone);
    const area = AREAS[p.limitArea];
    if (!area) return;
    const zone = ZONES.find((z) => z.area === p.limitArea);
    worse(zone ? zone.name : area.name, p.tone);
  });
  return out;
}

function nodeColor(mode: ChartMode, name: string): string {
  if (["Inbound doors", "Receiving", "Putaway", "Cross-dock"].includes(name)) return SERIES.recv[mode];
  if (ZONES.some((z) => z.name === name)) return SERIES.storage[mode];
  if (MODES.includes(name) || name === "Packing") return SERIES.pick[mode];
  return SERIES.carrier[mode];
}

export function sankeySource(s: WhState, mode: ChartMode, tones: Record<string, Tone>) {
  const names = new Set<string>();
  const links = Object.entries(s.flows)
    .filter(([, v]) => v > 20)
    .map(([key, v]) => {
      const [from, to] = key.split(">");
      names.add(from);
      names.add(to);
      const t = tones[to];
      return {
        from,
        to,
        value: String(Math.round(v)),
        color: t === "bad" ? tone(mode, t) : nodeColor(mode, from),
        alpha: t === "bad" ? "42" : mode === "dark" ? "26" : "20",
        tooltext: `${from} → ${to}<br><b>${fmtInt(v)}</b> units/h`,
      };
    });
  const order = [
    "Inbound doors",
    "Receiving",
    "Putaway",
    "Cross-dock",
    ...ZONES.map((z) => z.name),
    ...MODES,
    "Packing",
    ...CARRIERS.map((c) => c.name),
  ];
  const nodes = order
    .filter((n) => names.has(n))
    .map((label) => {
      const t = tones[label];
      return { label, color: t ? tone(mode, t) : nodeColor(mode, label) };
    });
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      orientation: "horizontal",
      nodeWidth: "12",
      nodeSpacing: "12",
      nodeLabelPosition: "start",
      nodeLabelFontSize: "13",
      nodeLabelFontBold: "0",
      textOutline: "0",
      nodeLabelFontColor: SERIES.ink[mode],
      showNodeValues: "0",
      linkCurvature: "0.5",
      linkHoverAlpha: "70",
      nodeHoverAlpha: "100",
      enableDrag: "0",
      chartLeftMargin: "4",
      chartRightMargin: "4",
      chartTopMargin: "8",
      chartBottomMargin: "8",
      numberSuffix: " u/h",
      formatNumberScale: "0",
      plotToolText: "$label<br><b>$value</b>",
    },
    nodes,
    links,
  };
}

export function waveRows(s: WhState, proj: Projection[]) {
  return s.waves.slice(0, 5).map((w, i) => ({ w, p: proj[i] }));
}

export function wavesSource(s: WhState, proj: Projection[], mode: ChartMode) {
  const rows = waveRows(s, proj);
  const part = (label: string, color: string, pick: (r: (typeof rows)[number]) => number, risk = false) => ({
    seriesname: label,
    color,
    data: rows.map((r) => {
      const v = Math.round(pick(r));
      const flagged = risk && !r.p.done && r.p.tone !== "ok";
      const c = flagged ? tone(mode, r.p.tone) : color;
      return { value: String(v), color: c, alpha: flagged && !r.w.released ? "55" : "100", toolText: `${waveName(r.w.k)}, ${CARRIERS[r.w.carrier].name}<br>${label}: <b>${fmtInt(v)}</b> units` };
    }),
  });
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      showSum: "0",
      plotSpacePercent: "38",
      numDivLines: "3",
      yAxisMaxValue: "4000",
      yAxisMinValue: "0",
      yAxisName: "Units",
      formatNumberScale: "1",
      numberScaleValue: "1000",
      numberScaleUnit: "K",
      decimals: "1",
      chartLeftMargin: "0",
      chartRightMargin: "10",
      chartTopMargin: "4",
      chartBottomMargin: "2",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "1",
      plotBorderAlpha: "100",
    },
    categories: [{ category: rows.map((r) => ({ label: `${clock(r.w.cutoff)} ${CARRIERS[r.w.carrier].id}` })) }],
    dataset: [
      part("Loaded", SERIES.ship[mode], (r) => r.w.loaded),
      part("Packed", SERIES.packed[mode], (r) => r.w.packed),
      part("Picked", SERIES.pick[mode], (r) => r.w.picked),
      part("Open", SERIES.open[mode], (r) => r.w.open.reduce((a, b) => a + b, 0), true),
    ],
  };
}

const SHORT_AREAS = ["Recv", "Put", "A", "B", "C", "D", "Pack", "Load"];

export function labourSource(s: WhState, need: number[], mode: ChartMode, tones: (Tone | null)[], compact: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      numDivLines: "3",
      yAxisMinValue: "0",
      // 12 px, the floor: eight area names share the panel's width.
      labelFontSize: "12",
      plotSpacePercent: "45",
      showValues: "0",
      chartLeftMargin: "0",
      chartRightMargin: "4",
      chartTopMargin: "14",
      labelDisplay: compact ? "rotate" : "auto",
      slantLabel: compact ? "1" : "0",
      drawCrossLine: "0",
    },
    categories: [{ category: AREAS.map((a, i) => ({ label: compact ? SHORT_AREAS[i] : a.name })) }],
    dataset: [
      {
        seriesname: "Assigned",
        renderAs: "column",
        color: SERIES.recv[mode],
        data: s.heads.map((h, i) => {
          const t = tones[i];
          return {
            value: String(h),
            color: t ? tone(mode, t) : i < 2 ? SERIES.recv[mode] : SERIES.pick[mode],
            toolText: `${AREAS[i].name}<br>Assigned <b>${h}</b><br>Needed <b>${need[i].toFixed(1)}</b>`,
          };
        }),
      },
      {
        seriesname: "Needed",
        renderAs: "line",
        color: SERIES.ink[mode],
        alpha: "0",
        lineThickness: "0",
        showValues: "0",
        drawAnchors: "1",
        anchorSides: "4",
        anchorRadius: "6",
        anchorBorderThickness: "1",
        anchorBorderColor: SERIES.ink[mode],
        anchorBgColor: SERIES.ink[mode],
        anchorAlpha: "100",
        data: need.map((n, i) => ({ value: n.toFixed(1), toolText: `${AREAS[i].name}<br>Needed <b>${n.toFixed(1)}</b> associates` })),
      },
    ],
  };
}

export function heatSource(s: WhState, mode: ChartMode) {
  const data = ZONES.flatMap((z, zi) =>
    Array.from({ length: SLOTS }, (_, ai) => ai).flatMap((ai) => {
      const v = s.heat[zi]?.[ai] ?? -1;
      if (ai >= z.slots || v < 0) return [];
      const picks = s.openPicks[zi] * SLOT_WEIGHTS[zi][ai];
      return [
        {
          rowid: z.id,
          columnid: String(ai + 1),
          value: String(Math.round(v)),
          displayValue: v >= HEAT_MAX ? `${HEAT_MAX}+` : String(Math.round(v)),
          toolText: `${z.name}, ${z.slotName} ${ai + 1}<br>${fmtInt(picks)} open picks<br>Load <b>${Math.round(v)}%</b> of picker capacity`,
        },
      ];
    }),
  );
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      showValues: "1",
      valueFontSize: "12",
      valueFontColor: SERIES.ink[mode],
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "3",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      showLegend: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      labelFontColor: SERIES.ink[mode],
      labelDisplay: "none",
      showHoverEffect: "1",
      plotHoverEffect: "1",
      hoverColor: SERIES.ink[mode],
      hoverAlpha: "15",
      drawCrossLine: "0",
    },
    rows: { row: ZONES.map((z) => ({ id: z.id, label: z.name })) },
    columns: { column: Array.from({ length: SLOTS }, (_, i) => ({ id: String(i + 1), label: String(i + 1) })) },
    dataset: [{ data }],
    colorRange: {
      gradient: "0",
      minValue: "0",
      code: NEUTRAL[mode].calm,
      color: HEAT_BANDS.map((band) => ({ code: heatColor(mode, band.key), minValue: String(band.min), maxValue: String(band.max), label: band.label })),
    },
  };
}

/** Units received and shipped each hour against the ship plan. Hours are two digits, so a phone fits every label. */
export function trendSource(s: WhState, mode: ChartMode) {
  const hours = trendHours(s);
  const now = Math.floor(s.t / 60);
  const byHour = new Map(s.hours.map((b) => [b.hour, b]));
  const cell = (h: number, pick: (b: NonNullable<ReturnType<typeof byHour.get>>) => number) => {
    const b = byHour.get(h);
    if (!b || h > now) return { value: "" };
    const v = pick(b);
    return h === now ? { value: String(Math.round(v)), alpha: "45" } : { value: String(Math.round(v)) };
  };
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      drawCrossLine: "1",
      crossLineAnimation: "0",
      numDivLines: "3",
      yAxisMinValue: "0",
      yAxisMaxValue: "6000",
      yAxisName: "Units per hour",
      formatNumberScale: "0",
      thousandSeparatorPosition: "3",
      plotSpacePercent: "35",
      lineThickness: "2",
      xAxisName: "Hour of day",
      chartLeftMargin: "2",
      chartRightMargin: "2",
      chartTopMargin: "10",
    },
    categories: [{ category: hours.map((h) => ({ label: hourLabel(h).slice(0, 2) })) }],
    dataset: [
      { seriesname: "Received", renderAs: "column", color: SERIES.recv[mode], data: hours.map((h) => cell(h, (b) => b.recv)) },
      { seriesname: "Shipped", renderAs: "column", color: SERIES.ship[mode], data: hours.map((h) => cell(h, (b) => b.ship)) },
      {
        seriesname: "Ship plan",
        renderAs: "line",
        color: SERIES.plan[mode],
        dashed: "1",
        dashLen: "4",
        dashGap: "3",
        drawAnchors: "0",
        lineThickness: "2",
        data: hours.map((h) => ({ value: String(planOut(h)) })),
      },
    ],
  };
}
