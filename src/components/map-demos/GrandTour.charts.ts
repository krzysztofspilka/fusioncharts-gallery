/** FusionCharts data sources for the grand tour stage. Pure functions of the model. */
import { hoverFill, mapHover } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { altitudeAt, climbAt, DEPARTMENTS, DEPT_SPANS, gradientAt, PLACES, routeAt, STAGE_KM, type Place } from "./GrandTour.geo";
import { gapText, GROUP_NAME, type GroupId, type GroupNow } from "./GrandTour.race";

type Pair = Record<ChartMode, string>;

export const INK: Pair = { dark: "#e8ebf2", light: "#14161d" };
export const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };
export const MUTED: Pair = { dark: "#9098aa", light: "#5a6175" };
/** Spain and the sea: the map box and the chart background share it, so the crop has no visible edge. */
export const SEA: Pair = { dark: "#171a22", light: "#f4f6fa" };
const LAND: Pair = { dark: "#20242f", light: "#eceff4" };

/** One colour per rider group, used on the map, the profile and the speed chart. */
export const GROUP_COLOR: Record<GroupId, Pair> = {
  break: { dark: "#f5a623", light: "#b86e00" },
  chase: { dark: "#ff6b9d", light: "#d6336c" },
  peloton: { dark: "#5fdcc0", light: "#0b8f82" },
  gruppetto: { dark: "#5b8def", light: "#3b63c9" },
};

/** The route where the head of the race has already passed, and the road still to come. */
export const RACED: Pair = { dark: "#b9a8ff", light: "#6d4bff" };
export const TO_COME: Pair = { dark: "#7b8296", light: "#8b93a7" };

/** Departments: done, the one the head of the race is in, still to come. */
export const DEPT_COLOR: Record<"done" | "current" | "next", Pair> = {
  done: { dark: "#1c3534", light: "#d6eee8" },
  current: { dark: "#352f63", light: "#e2dbff" },
  next: { dark: "#2b3243", light: "#dfe4ed" },
};

export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

const quiet = {
  animation: "0",
  showValues: "0",
  chartTopMargin: "8",
  // The trial watermark sits in the bottom-left corner. Keep axis labels clear of it.
  chartBottomMargin: "24",
  chartLeftMargin: "2",
  chartRightMargin: "8",
};

/* The map. */

export interface MapInput {
  mode: ChartMode;
  narrow: boolean;
  /** Where the head of the race is, for the department colours. */
  headKm: number;
  climb: string | null;
  /** Pixels per map unit. FusionMaps offsets marker labels in map units, so the padding has to cancel the scale. */
  pxPerUnit: number;
}

export type DeptState = "done" | "current" | "next";

function deptState(id: string, headKm: number): DeptState | null {
  const span = DEPT_SPANS.find((d) => d.id === id);
  if (!span) return null;
  if (headKm >= STAGE_KM - 1e-6) return "done";
  if (headKm >= span.to) return "done";
  if (headKm >= span.from) return "current";
  return "next";
}

/**
 * Changes only when the head of the race crosses into another department. The map is drawn about 17 times its
 * normal size, so a full redraw is a long task: redraw it on this key, not on every kilometre raced.
 */
export const deptKey = (headKm: number) => DEPT_SPANS.map((s) => deptState(s.id, headKm)).join(",");

const DEPT_WORD: Record<DeptState, string> = { done: "Raced", current: "Head of the race is here", next: "Still to come" };
const DEPT_VALUE: Record<DeptState, string> = { done: "1", current: "2", next: "3" };

function placeTip(p: Place): string {
  const toGo = STAGE_KM - p.km;
  const lines = [`<b>${p.name}</b>`];
  if (p.kind === "start") lines.push("Start, km 0", `${STAGE_KM} km to the finish`);
  if (p.kind === "sprint") lines.push(`Intermediate sprint, km ${p.km}`, `${toGo.toFixed(1)} km to the finish`);
  if (p.kind === "feed") lines.push(`Feed zone, km ${p.km}`, `${toGo.toFixed(1)} km to the finish`);
  if (p.kind === "town") lines.push(`km ${p.km}`, `${toGo.toFixed(1)} km to the finish`);
  if (p.climb) {
    const c = p.climb;
    lines.push(`${c.category === "HC" ? "Hors catégorie" : `Category ${c.category}`} climb, summit ${fmt(c.top)} m`, `${c.length} km at ${c.avg} %`);
    lines.push(p.kind === "finish" ? "Summit finish" : `${toGo.toFixed(1)} km to the finish`, "Click for the climb profile");
  }
  return lines.join("{br}");
}

const SHAPE: Record<Place["kind"], string> = { start: "circle", sprint: "diamond", climb: "triangle", feed: "arc", finish: "circle", town: "circle" };

/** Label position for each waypoint, so labels stay clear of the road. */
const LABEL_POS: Record<string, string> = {
  pau: "left",
  lourdes: "right",
  argeles: "left",
  luz: "bottom",
  tourmalet: "top",
  saintemarie: "top",
  aspin: "top",
  arreau: "right",
  peyresourde: "left",
  luchon: "right",
  superbagneres: "bottom",
};

/** A waypoint's map label, where it sits and the marker size in px. The overlay uses it to keep group labels clear. */
export function waypointLabel(p: Place, narrow: boolean): { text: string; pos: string; radius: number } {
  const scale = narrow ? 0.7 : 1;
  const radius = (p.kind === "town" ? 3.2 : p.kind === "finish" ? 8 : 7.5) * scale;
  const text = narrow && p.kind === "town" ? "" : p.climb ? `${p.short} ${p.climb.category === "HC" ? "HC" : `cat ${p.climb.category}`}` : p.short;
  return { text, pos: LABEL_POS[p.id] ?? "top", radius };
}

export function mapSource(input: MapInput) {
  const { mode, narrow, headKm, climb, pxPerUnit } = input;
  const ink = INK[mode];
  const data = DEPARTMENTS.map((d) => {
    const state = deptState(d.id, headKm);
    if (!state) return { id: d.id, toolText: `<b>${d.name}</b>{br}Not on today's route`, showLabel: "0" };
    const span = DEPT_SPANS.find((s) => s.id === d.id)!;
    return {
      id: d.id,
      value: DEPT_VALUE[state],
      showLabel: "0",
      // Each department lights up in its own colour; the grey of those still to come stays as it is.
      ...hoverFill(DEPT_COLOR[state][mode], mode),
      toolText: [`<b>${d.name}</b>`, DEPT_WORD[state], `km ${fmt(span.from)} to ${fmt(span.to)} of the route`].join("{br}"),
    };
  });

  // Every whole kilometre is an invisible marker, so the route can be a chain of connectors with its own tooltip each.
  const items: object[] = [];
  const last = Math.floor(STAGE_KM);
  const kms = [...Array.from({ length: last + 1 }, (_, k) => k), STAGE_KM];
  for (const k of kms) {
    const p = routeAt(k);
    // The pointer can rest on one of these between two connectors, so it carries the same reading.
    const tip = [`<b>km ${k === STAGE_KM ? STAGE_KM : fmt(k)}</b>`, k === STAGE_KM ? "The finish line" : `${(STAGE_KM - k).toFixed(1)} km to the finish`, `${fmt(altitudeAt(k))} m`].join("{br}");
    items.push({ id: `k${String(k).replace(".", "_")}`, shapeid: "circle", x: p.x.toFixed(2), y: p.y.toFixed(2), radius: "0.4", fillalpha: "0", borderalpha: "0", tooltext: tip, label: "" });
  }
  for (const p of PLACES) {
    const pt = routeAt(p.km);
    const on = climb === p.id;
    const { text, pos, radius } = waypointLabel(p, narrow);
    items.push({
      id: p.id,
      shapeid: SHAPE[p.kind],
      x: pt.x.toFixed(2),
      y: pt.y.toFixed(2),
      radius: radius.toFixed(1),
      fillcolor: p.kind === "sprint" ? (mode === "dark" ? "#3dd68c" : "#1fae6a") : p.kind === "feed" ? RACED[mode] : p.kind === "town" ? MUTED[mode] : ink,
      fillalpha: "100",
      bordercolor: on ? RACED[mode] : SURFACE[mode],
      borderthickness: on ? "3" : p.kind === "finish" ? "3" : "1.5",
      label: text,
      labelpos: pos,
      // The label sits radius + padding map units from the marker. Aim for radius + 5 px on screen instead.
      labelpadding: ((radius + 5) / Math.max(1, pxPerUnit) - radius).toFixed(3),
      tooltext: placeTip(p),
    });
  }

  // The road is drawn once in the still-to-come style. The race overlay draws the raced part on top as the race moves,
  // so progress never needs a full map redraw.
  const connectors: object[] = [];
  for (let i = 1; i < kms.length; i++) {
    const a = kms[i - 1];
    const b = kms[i];
    const c = climbAt((a + b) / 2);
    const lines = [`<b>km ${fmt(a)} to ${b === STAGE_KM ? STAGE_KM : fmt(b)}</b>`, `${(STAGE_KM - b).toFixed(1)} km to the finish`, `${fmt(altitudeAt(b))} m, ${gradientAt(a).toFixed(1)} %`];
    if (c) lines.push(`${c.name}, ${(c.km - b).toFixed(1)} km to the summit`);
    connectors.push({
      from: `k${String(a).replace(".", "_")}`,
      to: `k${String(b).replace(".", "_")}`,
      // Solid, not dashed: a dashed connector only takes the pointer on its dashes, so hovering the road would miss.
      color: TO_COME[mode],
      alpha: "75",
      thickness: narrow ? "2.5" : "3.5",
      tooltext: lines.join("{br}"),
      showhovereffect: "1",
      hovercolor: ink,
      hoveralpha: "100",
      hoverthickness: "6",
    });
  }

  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showLabels: "0",
      showToolTip: "1",
      showMarkerLabels: "1",
      markerFontColor: ink,
      markerFontSize: narrow ? "9" : "12",
      markerBorderHoverColor: ink,
      markerFillHoverAlpha: "100",
      showMarkerToolTip: "1",
      showConnectorLabels: "0",
      showConnectorToolTip: "1",
      nullEntityColor: LAND[mode],
      nullEntityAlpha: "100",
      entityBorderColor: SEA[mode],
      entityBorderThickness: "1.2",
      entityBorderAlpha: "100",
      ...mapHover(mode),
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      bgColor: SEA[mode],
      bgAlpha: "100",
      canvasBgAlpha: "0",
    },
    colorrange: {
      gradient: "0",
      color: [
        { minvalue: "0.5", maxvalue: "1.5", code: DEPT_COLOR.done[mode], displayValue: "Raced" },
        { minvalue: "1.5", maxvalue: "2.5", code: DEPT_COLOR.current[mode], displayValue: "Head of the race" },
        { minvalue: "2.5", maxvalue: "3.5", code: DEPT_COLOR.next[mode], displayValue: "Still to come" },
      ],
    },
    data,
    markers: { items, connectors },
  };
}

/* Stage profile: altitude by kilometre, the raced part filled, with a marker for every group. */

const PROFILE_LABELS: Record<number, string> = { 0: "Pau", 43: "Lourdes", 73: "Luz", 92: "Tourmalet", 122: "Aspin", 148: "Peyresourde", 179: "Superbagnères" };
const NARROW_LABELS = new Set([0, 92, 122]);

export function profileSource(groups: GroupNow[], headKm: number, selected: GroupId | null, mode: ChartMode, narrow: boolean) {
  const last = Math.floor(STAGE_KM);
  const ks = Array.from({ length: last + 1 }, (_, k) => k);
  const alt = ks.map((k) => Math.round(altitudeAt(k === last ? STAGE_KM : k)));
  const head = Math.floor(headKm);
  const groupSets = (["gruppetto", "peloton", "chase", "break"] as GroupId[]).map((id) => {
    const g = groups.find((x) => x.id === id);
    const at = g ? Math.min(last, Math.round(g.km)) : -1;
    const on = selected === id;
    return {
      seriesName: GROUP_NAME[id],
      renderAs: "line",
      color: GROUP_COLOR[id][mode],
      lineAlpha: "0",
      lineThickness: "0",
      drawAnchors: "1",
      anchorBgColor: GROUP_COLOR[id][mode],
      anchorBorderColor: on ? INK[mode] : SURFACE[mode],
      anchorBorderThickness: on ? "2.5" : "1.5",
      anchorRadius: g ? String(Math.round(5 + 6 * Math.sqrt(g.riders / 150))) : "0",
      anchorAlpha: "100",
      includeInLegend: g ? "1" : "0",
      data: ks.map((k) =>
        k === at && g
          ? {
              value: String(alt[k]),
              toolText: `<b>${g.name}</b>{br}${g.riders} riders, km ${g.km.toFixed(1)}{br}${g.gapToHead > 0 ? `${gapText(g.gapToHead)} behind the head` : "Head of the race"}`,
              displayValue: on && !narrow ? g.name : " ",
              showValue: on && !narrow ? "1" : "0",
            }
          : {},
      ),
    };
  });
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      showLegend: "1",
      legendPosition: "top",
      legendItemFontSize: "11",
      legendIconScale: "0.8",
      yAxisMinValue: "0",
      yAxisMaxValue: "2400",
      numDivLines: "3",
      adjustDiv: "0",
      numberSuffix: " m",
      formatNumberScale: "0",
      labelDisplay: "none",
      labelStep: "1",
      labelFontSize: narrow ? "9" : "11",
      valueFontSize: "11",
      valueFontColor: INK[mode],
      valueFontBold: "1",
      valuePosition: "above",
      drawCrossLine: "0",
      drawAnchors: "0",
      plotFillAlpha: "100",
      showToolTip: "1",
      plotToolText: "km $label{br}$dataValue",
    },
    categories: [{ category: ks.map((k) => ({ label: PROFILE_LABELS[k] && (!narrow || NARROW_LABELS.has(k)) ? PROFILE_LABELS[k] : "" })) }],
    dataset: [
      {
        seriesName: "Raced",
        renderAs: "area",
        color: RACED[mode],
        alpha: mode === "dark" ? "70" : "55",
        includeInLegend: "0",
        showPlotBorder: "1",
        plotBorderColor: RACED[mode],
        plotBorderThickness: "1.5",
        plotBorderAlpha: "100",
        data: ks.map((k) => (k <= head + 1 ? { value: String(alt[k]), toolText: `km ${k}{br}${fmt(alt[k])} m` } : {})),
      },
      {
        seriesName: "Still to come",
        renderAs: "area",
        color: TO_COME[mode],
        alpha: mode === "dark" ? "28" : "26",
        includeInLegend: "0",
        showPlotBorder: "1",
        plotBorderColor: TO_COME[mode],
        plotBorderThickness: "1",
        plotBorderAlpha: "90",
        data: ks.map((k) => (k >= head ? { value: String(alt[k]), toolText: `km ${k}{br}${fmt(alt[k])} m` } : {})),
      },
      ...groupSets,
    ],
  };
}

/* The breakaway's lead over the peloton, kilometre by kilometre. */

export function leadSource(lead: (number | null)[], mode: ChartMode, narrow: boolean) {
  const step = narrow ? 40 : 20;
  const cats: object[] = [];
  lead.forEach((_, k) => {
    cats.push({ label: k % step === 0 ? String(k) : "", showLabel: k % step === 0 && k > 0 ? "1" : "0" });
    if (k === Math.round(STAGE_KM - 20)) cats.push({ vLine: "true", label: "20 km to go", color: MUTED[mode], alpha: "70", dashed: "1", showLabelBorder: "0", labelPosition: "0.04", labelHAlign: "right", labelVAlign: "top" });
  });
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      showLegend: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "420",
      numDivLines: "6",
      adjustDiv: "0",
      formatNumberScale: "1",
      defaultNumberScale: " s",
      numberScaleValue: "60",
      numberScaleUnit: " min",
      scaleRecursively: "0",
      decimals: "0",
      labelDisplay: "none",
      labelStep: "1",
      drawAnchors: "0",
      lineThickness: "2.4",
      showToolTip: "1",
      drawCrossLine: "1",
      vDivLineAlpha: "0",
      vLineLabelBgAlpha: "0",
      vLineLabelBgColor: SURFACE[mode],
      xAxisName: narrow ? "" : "km",
      xAxisNameFontSize: "11",
    },
    categories: [{ category: cats }],
    dataset: [
      {
        seriesName: "Lead over the peloton",
        color: GROUP_COLOR.break[mode],
        data: lead.map((v, k) => (v === null ? {} : { value: String(v), toolText: `km ${k}{br}Breakaway leads by ${gapText(v)}` })),
      },
    ],
  };
}

/* Live speed of the selected group. */

export function speedSource(history: { label: string; value: number }[], id: GroupId, mode: ChartMode) {
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      showLegend: "0",
      numDisplaySets: "40",
      showRealTimeValue: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "80",
      numDivLines: "3",
      adjustDiv: "0",
      numberSuffix: " km/h",
      labelDisplay: "none",
      labelStep: "10",
      showLabels: "1",
      drawAnchors: "0",
      lineThickness: "2.2",
      showToolTip: "1",
      plotToolText: "$label{br}$dataValue",
      decimals: "1",
      refreshInterval: "1",
      updateInterval: "1",
    },
    categories: [{ category: history.map((h) => ({ label: h.label })) }],
    dataset: [{ seriesName: `${GROUP_NAME[id]} speed`, color: GROUP_COLOR[id][mode], data: history.map((h) => ({ value: h.value.toFixed(1) })) }],
  };
}

/* One climb, kilometre by kilometre, coloured by gradient like a race road book. */

export function gradientColor(g: number, mode: ChartMode): string {
  if (g < 4) return mode === "dark" ? "#3dd68c" : "#1fae6a";
  if (g < 6) return mode === "dark" ? "#f5c542" : "#c99a00";
  if (g < 8) return mode === "dark" ? "#ff8a4c" : "#e0601b";
  return mode === "dark" ? "#ff5d6c" : "#d92d43";
}

export function climbSource(place: Place, headKm: number, mode: ChartMode, narrow: boolean) {
  const c = place.climb!;
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      showLegend: "0",
      showValues: narrow ? "0" : "1",
      valueFontSize: "10",
      valueFontColor: INK[mode],
      placeValuesInside: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "12",
      numDivLines: "3",
      adjustDiv: "0",
      numberSuffix: " %",
      decimals: "1",
      forceDecimals: "1",
      plotSpacePercent: "18",
      labelFontSize: "10",
      labelDisplay: "none",
      labelStep: narrow ? "4" : "2",
      xAxisName: "km from the foot",
      xAxisNameFontSize: "11",
      showToolTip: "1",
    },
    data: c.gradients.map((g, i) => {
      const from = c.foot + i;
      const climbed = headKm >= Math.min(place.km, from + 1);
      return {
        label: String(i + 1),
        value: g.toFixed(1),
        color: gradientColor(g, mode),
        alpha: climbed ? "100" : "45",
        toolText: `Kilometre ${i + 1} of ${Math.ceil(c.length)}{br}${g.toFixed(1)} %, to ${fmt(altitudeAt(Math.min(place.km, from + 1)))} m{br}${climbed ? "Climbed by the head of the race" : "Still to climb"}`,
      };
    }),
  };
}
