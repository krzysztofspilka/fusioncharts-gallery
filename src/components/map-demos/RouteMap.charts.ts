/** FusionCharts data sources for the Route Map example. Pure functions of the journey models. */
import { hoverFill, mapHover, rangeColor } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { COUNTRIES } from "./FollowTheSun.geo";
import { JOURNEYS, type JourneyId, type Mode } from "./RouteMap.data";
import { dailyKm, fmtDays, MAX_DAYS, MODELS, pathRuns, type JourneyModel } from "./RouteMap.model";

type Pair = Record<ChartMode, string>;

export const JOURNEY_COLOR: Record<JourneyId, Pair> = {
  bly: { dark: "#ff8a5c", light: "#d9480f" },
  zeppelin: { dark: "#a58bff", light: "#6d4bff" },
  post: { dark: "#2fd3c0", light: "#0b8f82" },
};
export const INK: Pair = { dark: "#eef0f6", light: "#14161d" };
export const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };
export const SEA: Pair = { dark: "#171a22", light: "#f4f6fa" };
const LAND: Pair = { dark: "#262b37", light: "#e3e7ee" };
const MUTED: Pair = { dark: "#7d8597", light: "#8a91a3" };
/** Countries with a stop, by how many of the shown journeys stopped there. */
const STOPPED: Pair[] = [
  { dark: "#2f3a55", light: "#d3dcf3" },
  { dark: "#3b4c78", light: "#b6c6ee" },
  { dark: "#4c62a3", light: "#93abe8" },
];

export const MODE_WORD: Record<Mode, string> = { ship: "by ship", train: "by train", airship: "by airship", plane: "by plane" };

const COUNTRY_ID = new Map(COUNTRIES.map(([id, name]) => [name, id]));

export interface MapInput {
  shown: JourneyId[];
  selectedStop: string | null;
  mode: ChartMode;
  narrow: boolean;
}

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`;
}

function countryLayer(shown: JourneyId[], mode: ChartMode) {
  const single = shown.length === 1 ? shown[0] : null;
  const range = single
    ? { gradient: "0", color: [{ minvalue: "0.5", maxvalue: "1.5", code: stopTint(shown, mode) }] }
    : { gradient: "0", color: STOPPED.map((c, i) => ({ minvalue: String(i + 0.5), maxvalue: String(i + 1.5), code: c[mode] })) };
  const visits = new Map<string, Map<JourneyId, string[]>>();
  for (const id of shown) {
    for (const s of MODELS[id].stops) {
      const byJourney = visits.get(s.country) ?? new Map<JourneyId, string[]>();
      byJourney.set(id, [...new Set([...(byJourney.get(id) ?? []), s.name])]);
      visits.set(s.country, byJourney);
    }
  }
  const data = [...visits.entries()].flatMap(([country, byJourney]) => {
    const id = COUNTRY_ID.get(country);
    if (!id) return [];
    const value = String(byJourney.size);
    const lines = [...byJourney.entries()].map(([j, names]) => `${MODELS[j].journey.short}: ${names.join(", ")}`);
    return [{ id, value, showLabel: "0", toolText: [`<b>${country}</b>`, ...lines].join("{br}"), ...hoverFill(rangeColor(value, range), mode) }];
  });
  return { range, data };
}

const dash = (m: Mode) => (m === "train" ? { dashed: "1", dashLen: "5", dashGap: "4" } : {});

function legTip(m: JourneyModel, leg: number): string {
  const l = m.legs[leg];
  if (!l) return "";
  return [`<b>${m.journey.short}: ${l.from.name} to ${l.to.name}</b>`, `${l.to.by ?? MODE_WORD[l.mode]}`, `${fmtDays(l.travel)} on the way`].join("{br}");
}

const RUNS = Object.fromEntries(JOURNEYS.map((j) => [j.id, pathRuns(MODELS[j.id].path)])) as Record<JourneyId, ReturnType<typeof pathRuns>>;

/** The stop a route's path marker leads to, such as "bly:aden" for a point on the leg from Port Said. */
export function stopAhead(markerId: string): string | null {
  const [id, run, index] = markerId.split("-") as [JourneyId, string, string];
  const p = RUNS[id]?.[Number(run)]?.[Number(index)];
  if (!p) return null;
  const m = MODELS[id];
  const stop = m.stops.find((s) => s.in >= p.hours - 1e-6) ?? m.stops[m.stops.length - 1];
  return `${id}:${stop.id}`;
}

/** Stops that get a name on the map: the picked one, the finish, then others in order, wherever there is room. */
function labelledStops(m: JourneyModel, picked: string | null): Set<string> {
  const order = [...m.stops].sort((a, b) => Number(b.id === picked) - Number(a.id === picked) || Number(b.index === m.stops.length - 1) - Number(a.index === m.stops.length - 1) || a.index - b.index);
  const kept: typeof order = [];
  for (const s of order) if (kept.every((k) => Math.hypot(k.at.x - s.at.x, (k.at.y - s.at.y) * 2.5) > 120)) kept.push(s);
  return new Set(kept.map((s) => s.id));
}

/** The map: countries with a stop, each journey's route as a chain of connectors, and its stops. */
export function mapSource({ shown, selectedStop, mode, narrow }: MapInput) {
  const { range, data } = countryLayer(shown, mode);
  const items: object[] = [];
  const connectors: object[] = [];
  for (const id of shown) {
    const m = MODELS[id];
    const color = JOURNEY_COLOR[id][mode];
    // Each path point is an invisible marker, so the route can be drawn as connectors that follow the great circle.
    RUNS[id].forEach((run, r) => {
      run.forEach((p, i) => {
        items.push({ id: `${id}-${r}-${i}`, shapeid: "circle", x: p.x.toFixed(1), y: p.y.toFixed(1), radius: "0.3", fillalpha: "0", borderalpha: "0", tooltext: legTip(m, Math.max(0, m.stops.findIndex((s) => s.in >= p.hours - 1e-6) - 1)) });
        if (!i) return;
        const leg = Math.max(0, m.stops.findIndex((s) => s.in >= p.hours - 1e-6) - 1);
        connectors.push({
          from: `${id}-${r}-${i - 1}`,
          to: `${id}-${r}-${i}`,
          color,
          alpha: mode === "dark" ? "45" : "40",
          thickness: narrow ? "1.5" : "2.2",
          tooltext: legTip(m, leg),
          showhovereffect: "1",
          hovercolor: color,
          hoveralpha: "100",
          hoverthickness: narrow ? "3" : "4",
          ...dash(m.legs[leg]?.mode ?? "ship"),
        });
      });
    });
    const single = shown.length === 1;
    const labelled = single && !narrow ? labelledStops(m, selectedStop?.split(":")[1] ?? null) : new Set<string>();
    for (const s of m.stops) {
      const ends = s.index === 0 || s.index === m.stops.length - 1;
      const on = selectedStop === `${id}:${s.id}`;
      const arrive = s.index === 0 ? "Start" : `Day ${s.day}, ${s.by ?? MODE_WORD[s.mode ?? "ship"]}`;
      items.push({
        id: `${id}:${s.id}`,
        shapeid: "circle",
        x: s.at.x.toFixed(1),
        y: s.at.y.toFixed(1),
        radius: String((ends ? 6 : on ? 6 : 4.2) * (narrow ? 0.7 : 1)),
        fillcolor: ends ? SURFACE[mode] : color,
        fillalpha: "100",
        bordercolor: on ? INK[mode] : ends ? color : SURFACE[mode],
        borderthickness: on ? "2.5" : ends ? "2.5" : "1.2",
        label: labelled.has(s.id) ? s.name : "",
        labelpos: s.lat > 45 ? "top" : "bottom",
        tooltext: [`<b>${s.name}, ${s.country}</b>`, `${m.journey.name} ${m.journey.year}`, arrive, s.fact ?? "", "Click for this stop"].filter(Boolean).join("{br}"),
      });
    }
  }
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showLabels: "0",
      showToolTip: "1",
      showMarkerLabels: "1",
      markerFontColor: INK[mode],
      markerFontSize: "11",
      markerBorderHoverColor: INK[mode],
      markerFillHoverAlpha: "100",
      showMarkerToolTip: "1",
      showConnectorToolTip: "1",
      showConnectorLabels: "0",
      adjustViewPortForMarkers: "0",
      nullEntityColor: LAND[mode],
      nullEntityAlpha: "100",
      entityBorderColor: SEA[mode],
      entityBorderThickness: "0.6",
      entityBorderAlpha: "100",
      ...mapHover(mode),
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      bgColor: SEA[mode],
      bgAlpha: "100",
      canvasBgAlpha: "0",
      showCanvasBorder: "0",
      showBorder: "0",
    },
    colorrange: range,
    data,
    markers: { items, connectors },
  };
}

const quiet = {
  animation: "0",
  showValues: "0",
  chartTopMargin: "8",
  // The trial notice sits in the bottom-left corner: keep labels clear of it.
  chartBottomMargin: "24",
  chartLeftMargin: "2",
  chartRightMargin: "8",
};

/** Distance along the route by the end of each day, one line a journey, drawn up to the moment on the clock. */
export function progressSource(shown: JourneyId[], hours: number, mode: ChartMode, narrow: boolean) {
  const step = narrow ? 14 : 7;
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      showLegend: "1",
      legendPosition: "top",
      legendItemFontSize: "11",
      drawAnchors: "0",
      lineThickness: "2.4",
      numDivLines: "3",
      yAxisMinValue: "0",
      yAxisMaxValue: "45000",
      formatNumberScale: "1",
      numberScaleValue: "1000",
      numberScaleUnit: "k",
      numberSuffix: " km",
      labelDisplay: "none",
      plotToolText: "$seriesName, day $label{br}$dataValue along the route",
      drawCrossLine: "1",
    },
    // Day labels start at the second step: the trial notice sits under the first.
    categories: [{ category: Array.from({ length: MAX_DAYS }, (_, i) => ({ label: String(i + 1), showLabel: i + 1 >= step * 2 && (i + 1) % step === 0 ? "1" : "0" })) }],
    dataset: shown.map((id) => {
      const m = MODELS[id];
      const color = JOURNEY_COLOR[id][mode];
      return {
        seriesName: `${m.journey.name} ${m.journey.year}`,
        color,
        // The legend draws a series' anchor colours, so they match its line even with anchors hidden.
        anchorBgColor: color,
        anchorBorderColor: color,
        data: dailyKm(m, hours).map((v) => (v === null ? {} : { value: String(Math.round(v)) })),
      };
    }),
  };
}

/** The tint of a country with a stop, as the legend shows it. */
export function stopTint(shown: JourneyId[], mode: ChartMode): string {
  return shown.length === 1 ? mix(LAND[mode], JOURNEY_COLOR[shown[0]][mode], mode === "dark" ? 0.3 : 0.24) : STOPPED[1][mode];
}

/** Time moving and time waiting: per leg for one journey, per journey when all three are shown. */
export function legsSource(shown: JourneyId[], current: number, mode: ChartMode, narrow: boolean) {
  const single = shown.length === 1 ? MODELS[shown[0]] : null;
  const rows = single
    ? single.legs.map((l, i) => ({ label: `${narrow ? "" : "To "}${l.to.name}`, travel: l.travel, wait: l.wait, color: JOURNEY_COLOR[single.journey.id][mode], on: i === current }))
    : JOURNEYS.map((j) => {
        const m = MODELS[j.id];
        return { label: `${j.short} ${j.year}`, travel: m.legs.reduce((s, l) => s + l.travel, 0), wait: m.legs.reduce((s, l) => s + l.wait, 0), color: JOURNEY_COLOR[j.id][mode], on: true };
      });
  const days = (h: number) => (h / 24).toFixed(2);
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      // Room under the axis for the trial notice.
      chartBottomMargin: "34",
      showLegend: "1",
      legendPosition: "top",
      legendItemFontSize: "11",
      numDivLines: "3",
      numberSuffix: " d",
      decimals: "1",
      plotSpacePercent: "35",
      labelFontSize: narrow ? "10" : "11",
      plotToolText: "$label{br}$seriesName: $dataValue",
      showSum: single ? "0" : "1",
    },
    categories: [{ category: rows.map((r) => ({ label: r.label })) }],
    dataset: [
      { seriesName: "Moving", color: single ? JOURNEY_COLOR[single.journey.id][mode] : INK[mode], data: rows.map((r) => ({ value: days(r.travel), color: r.color, alpha: r.on ? "95" : "55" })) },
      { seriesName: "Waiting at the stop", color: MUTED[mode], data: rows.map((r) => ({ value: days(r.wait), alpha: r.on ? "85" : "45" })) },
    ],
  };
}
