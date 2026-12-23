/**
 * Chart configs for the song contest. Pure builders: they read the contest at one step and
 * return FusionCharts JSON, so the page can push each vote through `setJSONData`.
 */
import type { MapScale } from "@/components/dashboards/kit";
import { hoverFill, mapHover } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { BLOCS, COUNTRIES, NOT_TAKING_PART, type Bloc } from "./SongContest.data";
import { MARKER_XY } from "./SongContest.geo";
import {
  ACT_OF,
  FINALISTS,
  flowsAt,
  includes,
  IS_FINALIST,
  N,
  pairFlows,
  scoresAt,
  standings,
  twelvesAt,
  type Contest,
  type Direction,
  type Kind,
  type View,
} from "./SongContest.sim";

type Pair = Record<ChartMode, string>;

const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };
export const INK: Pair = { dark: "#e8ebf2", light: "#14161d" };
const MUTED: Pair = { dark: "#9098aa", light: "#5a6175" };
/** Countries sitting the year out, and countries that vote but are not in the final. */
export const AWAY: Pair = { dark: "#1f222b", light: "#eef0f4" };
export const VOTER: Pair = { dark: "#343a49", light: "#d3d8e2" };
export const JURY: Pair = { dark: "#f5a623", light: "#b86e00" };
export const TELE: Pair = { dark: "#5fdcc0", light: "#0b8a75" };
/** Twelve points, and the winner. */
export const TWELVE: Pair = { dark: "#ff6b9d", light: "#d6336c" };
/** Text on a twelve-points fill: dark on the bright pink, white on the deeper one. */
export const ON_TWELVE: Pair = { dark: "#14161d", light: "#ffffff" };

/** Points so far. Stops sit roughly on a square-root scale so the early votes show. */
export const RAMP: { value: number; dark: string; light: string }[] = [
  { value: 0, dark: "#2a2741", light: "#ebe7fb" },
  { value: 40, dark: "#3b3270", light: "#d3c8fb" },
  { value: 120, dark: "#5543b0", light: "#a893f6" },
  { value: 250, dark: "#7d5ff0", light: "#7a5aea" },
  { value: 400, dark: "#ab95ff", light: "#5132c8" },
  { value: 600, dark: "#e3dbff", light: "#2c1789" },
];
const RAMP_TOP = RAMP[RAMP.length - 1].value;

export const BLOC_COLOR: Record<Bloc, Pair> = {
  nordic: { dark: "#5b8def", light: "#2f62c9" },
  west: { dark: "#8a6cff", light: "#6d4bff" },
  south: { dark: "#f5a623", light: "#b86e00" },
  central: { dark: "#3dd68c", light: "#1a8a55" },
  balkan: { dark: "#ff6b9d", light: "#d6336c" },
  east: { dark: "#5fdcc0", light: "#0b8a75" },
};

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`;
}

/** The ramp colour for a score, the same interpolation the map's gradient colour range uses. */
function rampColor(value: number, mode: ChartMode): string {
  if (value <= 0) return RAMP[0][mode];
  for (let i = 1; i < RAMP.length; i++) {
    if (value <= RAMP[i].value) return mix(RAMP[i - 1][mode], RAMP[i][mode], (value - RAMP[i - 1].value) / (RAMP[i].value - RAMP[i - 1].value));
  }
  return RAMP[RAMP.length - 1][mode];
}

export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
export const ordinal = (n: number) => {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th";
  return `${n}${s}`;
};
export const possessive = (name: string) => (name.endsWith("s") ? `${name}'` : `${name}'s`);
const kindWord = (k: Kind) => (k === "jury" ? "jury" : "televote");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A rich tooltip card. FusionCharts renders the HTML inside its own tooltip box. */
function card(title: string, sub: string | null, rows: [string, string][], foot?: string): string {
  const lines = rows.map(([k, v]) => `<div style="display:flex;justify-content:space-between;gap:18px"><span style="opacity:.72">${esc(k)}</span><b style="font-weight:600">${esc(v)}</b></div>`).join("");
  return `<div style="min-width:210px;line-height:1.55"><div style="font-weight:600;font-size:13px">${esc(title)}</div>${sub ? `<div style="opacity:.72;margin-bottom:4px">${esc(sub)}</div>` : ""}${lines}${foot ? `<div style="margin-top:6px;opacity:.72">${esc(foot)}</div>` : ""}</div>`;
}

export type Phase = "pre" | "landed" | "faded";

export interface MapFrame {
  ct: Contest;
  step: number;
  phase: Phase;
  view: View;
  mode: ChartMode;
  narrow: boolean;
  /** Pixels per base unit. */
  k: number;
  sel: number | null;
  dir: Direction;
  /** The map's own scaling, read after its first draw. Needed to place annotations. */
  scale: MapScale | null;
}

/** Where the spotlight sits at a step: the jury now voting, or the act whose televote is revealed. */
function spotlightOf(ct: Contest, step: number): number | null {
  const s = ct.steps[step];
  if (s?.kind === "jury") return s.voter;
  if (s?.kind === "tele") return s.finalist;
  if (s?.kind === "final") return ct.winner;
  return null;
}

function countryTip(ct: Contest, step: number, view: View, c: number, place: number | null, score: number): string {
  const country = COUNTRIES[c];
  const act = ACT_OF[c];
  const j = ct.juryAt[step][c];
  const t = ct.teleAt[step][c];
  const rows: [string, string][] = [];
  if (act) {
    rows.push(["Points", fmt(score)]);
    if (place) rows.push(["Place", ordinal(place)]);
    if (view === "both") {
      rows.push(["From the juries", fmt(j)]);
      rows.push(["From the televote", ct.teleStep[c] <= step ? fmt(t) : "Not revealed yet"]);
    }
    let twelves = 0;
    for (let v = 0; v < N; v++) {
      if (includes(view, "jury") && ct.juryStep[v] <= step && ct.jury[v][c] === 12) twelves++;
      if (includes(view, "tele") && ct.teleStep[c] <= step && ct.tele[v][c] === 12) twelves++;
    }
    rows.push(["Sets of 12 points", String(twelves)]);
  }
  const voted = ct.juryStep[c] <= step;
  rows.push(["Jury has voted", voted ? "Yes" : "Not yet"]);
  if (voted) {
    const top = ct.jury[c].indexOf(12);
    if (top >= 0) rows.push(["Jury 12 points to", COUNTRIES[top].name]);
  }
  return card(country.name, act ? `${act.artist}, “${act.song}”` : "Votes, not in the final", rows, "Click to see its votes");
}

function mapChart(mode: ChartMode, narrow: boolean, k: number) {
  return {
    ...chartSkin(mode),
    animation: "0",
    showLegend: "0",
    showLabels: "0",
    showToolTip: "1",
    showToolTipShadow: "0",
    showMarkerLabels: "1",
    showMarkerToolTip: "1",
    adjustViewPortForMarkers: "0",
    nullEntityColor: AWAY[mode],
    nullEntityAlpha: "100",
    entityBorderColor: SURFACE[mode],
    entityBorderThickness: "0.6",
    entityBorderAlpha: "100",
    ...mapHover(mode),
    markerFontColor: INK[mode],
    markerFontSize: narrow ? "9" : k > 1.6 ? "11" : "10",
    markerBorderHoverColor: INK[mode],
    markerBorderHoverThickness: "1.6",
    connectorHoverAlpha: "100",
    connectorLabelBgColor: SURFACE[mode],
    connectorLabelBorderColor: SURFACE[mode],
    connectorFontSize: narrow ? "9" : "11",
    connectorFontColor: INK[mode],
    chartTopMargin: "0",
    chartBottomMargin: "0",
    chartLeftMargin: "0",
    chartRightMargin: "0",
    toolTipBgAlpha: "96",
    showCanvasBorder: "0",
    bgAlpha: "0",
    canvasBgAlpha: "0",
  };
}

function colorRange(mode: ChartMode) {
  return {
    gradient: "1",
    minvalue: "0",
    code: RAMP[0][mode],
    startlabel: "0",
    endlabel: `${RAMP_TOP}+`,
    color: RAMP.slice(1).map((r) => ({ maxvalue: String(r.value), code: r[mode] })),
  };
}

const PHASE_ALPHA: Record<Phase, number> = { pre: 0, landed: 95, faded: 38 };

export function mapSource(f: MapFrame) {
  const { ct, step, phase, view, mode, narrow, k, sel, dir, scale } = f;
  const scores = scoresAt(ct, step, view);
  const order = standings(ct, step, view);
  const place = new Map(order.map((c, i) => [c, i + 1]));
  const spot = spotlightOf(ct, step);
  const kind = ct.steps[step]?.kind;
  const final = kind === "final";
  const flood = final ? (phase === "pre" ? 0.4 : phase === "landed" ? 0.75 : 1) : 0;
  const live = sel === null ? flowsAt(ct, step, view) : [];
  const gained = new Map<number, number>();
  for (const fl of live) gained.set(fl.to, (gained.get(fl.to) ?? 0) + fl.points);

  const data: object[] = COUNTRIES.map((c, i) => {
    const finalist = IS_FINALIST[i];
    const score = scores[i];
    const tip = countryTip(ct, step, view, i, finalist ? (place.get(i) ?? null) : null, score);
    const item: Record<string, string> = { id: c.id, toolText: tip };
    if (finalist) {
      item.value = String(Math.min(score, RAMP_TOP));
      Object.assign(item, hoverFill(rampColor(score, mode), mode));
    } else {
      // Voting countries carry no score but open their votes on click, so they react, keeping their own colour.
      item.color = VOTER[mode];
      item.showHoverEffect = "1";
      Object.assign(item, hoverFill(VOTER[mode], mode));
    }
    if (final && i === ct.winner) {
      item.color = mix(rampColor(score, mode), TWELVE[mode], flood);
      Object.assign(item, hoverFill(item.color, mode));
    }
    if (sel !== null && i !== sel) item.alpha = "60";
    if (i === spot && !final) {
      item.borderColor = INK[mode];
      item.borderThickness = "1.3";
      item.borderAlpha = "90";
    }
    if (i === sel) {
      item.borderColor = TWELVE[mode];
      item.borderThickness = "1.6";
      item.borderAlpha = "100";
    }
    return item;
  });
  for (const away of NOT_TAKING_PART) data.push({ id: away.id, toolText: card(away.name, null, [], "Not taking part this year") });

  // Markers: a numbered badge at each finalist's capital, a small dot where a country only votes.
  const badge = narrow ? 8 : Math.max(9, Math.min(13, 6 * k));
  const showAll = !narrow;
  const top5 = new Set(order.slice(0, narrow ? 3 : 5));
  const items: object[] = COUNTRIES.map((c, i) => {
    const xy = MARKER_XY[i];
    const tip = countryTip(ct, step, view, i, IS_FINALIST[i] ? (place.get(i) ?? null) : null, scores[i]);
    if (!IS_FINALIST[i]) {
      return { id: `m${i}`, shapeid: "circle", x: xy.x.toFixed(1), y: xy.y.toFixed(1), radius: narrow ? "2" : "3", fillcolor: MUTED[mode], fillalpha: "80", bordercolor: SURFACE[mode], borderthickness: "1", tooltext: tip };
    }
    const got = phase !== "pre" ? (gained.get(i) ?? 0) : 0;
    const twelve = got >= 12 && live.some((fl) => fl.to === i && fl.points === 12);
    const labelled = showAll || top5.has(i) || got > 0 || i === sel;
    const winner = final && i === ct.winner;
    return {
      id: `m${i}`,
      shapeid: "circle",
      x: xy.x.toFixed(1),
      y: xy.y.toFixed(1),
      radius: (labelled ? badge + (winner ? 4 : got > 0 ? 2 : 0) : narrow ? 2.5 : 4).toFixed(1),
      fillcolor: winner ? TWELVE[mode] : twelve ? TWELVE[mode] : SURFACE[mode],
      fillalpha: "100",
      bordercolor: winner || twelve ? TWELVE[mode] : got > 0 ? (kind === "tele" ? TELE[mode] : JURY[mode]) : rampColor(Math.max(scores[i], 120), mode),
      borderthickness: got > 0 || winner ? "2" : "1.2",
      label: labelled ? String(scores[i]) : "",
      labelpos: "center",
      font: "Inter, system-ui, sans-serif",
      fontcolor: winner || twelve ? ON_TWELVE[mode] : INK[mode],
      fontbold: "1",
      tooltext: tip,
    };
  });

  // Point flows: the step's votes, or everything the selected country gave or received.
  const connectors: object[] = [];
  const a = PHASE_ALPHA[phase];
  const thick = (p: number) => (narrow ? 0.6 + p * 0.16 : (0.8 + p * 0.34) * Math.min(1.25, Math.max(0.8, k / 1.7)));
  if (sel === null && a > 0) {
    for (const fl of live) {
      const color = fl.points === 12 ? TWELVE[mode] : fl.kind === "jury" ? JURY[mode] : TELE[mode];
      const from = COUNTRIES[fl.from].name;
      const to = COUNTRIES[fl.to].name;
      const tip = card(`${fl.points} ${fl.points === 1 ? "point" : "points"} to ${to}`, `From ${possessive(from)} ${kindWord(fl.kind)}`, [], `Click to see ${possessive(to)} votes`);
      const label = kind === "tele" ? (fl.points === 12 && !narrow ? "12" : "") : narrow && fl.points < 10 ? "" : String(fl.points);
      if (fl.points === 12) {
        connectors.push({ from: `m${fl.from}`, to: `m${fl.to}`, color, alpha: String(Math.round(a * 0.3)), thickness: (thick(12) * 3).toFixed(1), tooltext: tip, label: "" });
      }
      connectors.push({ from: `m${fl.from}`, to: `m${fl.to}`, color, alpha: String(a), thickness: thick(fl.points).toFixed(1), tooltext: tip, label: a >= 60 ? label : "" });
    }
  } else if (sel !== null) {
    for (const p of pairFlows(ct, step, view, sel, dir)) {
      const pts = p.jury + p.tele;
      const color = p.jury && p.tele ? INK[mode] : p.jury ? JURY[mode] : TELE[mode];
      const other = COUNTRIES[p.other].name;
      const me = COUNTRIES[sel].name;
      const rows: [string, string][] = [];
      if (p.jury) rows.push(["Jury", `${p.jury} points`]);
      if (p.tele) rows.push(["Televote", `${p.tele} points`]);
      const title = dir === "received" ? `${other} gave ${me} ${pts} points` : `${me} gave ${other} ${pts} points`;
      const fromId = dir === "received" ? p.other : sel;
      const toId = dir === "received" ? sel : p.other;
      connectors.push({ from: `m${fromId}`, to: `m${toId}`, color, alpha: "90", thickness: thick(Math.min(12, pts * 0.6)).toFixed(1), tooltext: card(title, null, rows, `Click to see ${possessive(other)} votes`), label: narrow && pts < 12 ? "" : String(pts) });
    }
  }

  // The spotlight: an annotation ring around the country now voting, placed from its latitude and longitude.
  // Always sent, even empty: setJSONData keeps the last frame's annotations when the new data has none.
  const annotations =
    scale && spot !== null
      ? {
          autoScale: "0",
          showBelow: "0",
          groups: [
            {
              id: "song-spot",
              showBelow: "0",
              items: [
                {
                  id: "song-ring",
                  type: "circle",
                  x: String(scale.tx + MARKER_XY[spot].x * scale.s),
                  y: String(scale.ty + MARKER_XY[spot].y * scale.s),
                  radius: String(Math.round((narrow ? 15 : 26) * (final ? 1.4 : 1))),
                  fillAlpha: "0",
                  showBorder: "1",
                  borderColor: final ? TWELVE[mode] : kind === "tele" ? TELE[mode] : INK[mode],
                  borderThickness: narrow ? "1.5" : "2",
                  borderAlpha: "85",
                },
              ],
            },
          ],
        }
      : { autoScale: "0", groups: [{ id: "song-spot", items: [] }] };

  return {
    chart: mapChart(mode, narrow, k),
    colorrange: colorRange(mode),
    data,
    markers: { items, ...(connectors.length ? { connectors } : {}) },
    annotations,
  };
}

/* The scoreboard: every finalist, re-sorted after each vote. */

export function scoreboardSource(ct: Contest, step: number, view: View, sel: number | null, mode: ChartMode, narrow: boolean) {
  const order = standings(ct, step, view);
  const live = flowsAt(ct, step, view);
  const gained = new Map<number, number>();
  for (const fl of live) gained.set(fl.to, (gained.get(fl.to) ?? 0) + fl.points);
  const label = (c: number) => {
    const name = narrow ? COUNTRIES[c].code : COUNTRIES[c].name;
    const g = gained.get(c);
    return g ? `${name}  +${g}` : name;
  };
  const alpha = (c: number) => (sel === null || sel === c ? "95" : "40");
  const tip = (c: number) => {
    const act = ACT_OF[c];
    const j = ct.juryAt[step][c];
    const t = ct.teleAt[step][c];
    const lines = [`<b>${esc(COUNTRIES[c].name)}</b>`, act ? esc(`${act.artist}, “${act.song}”`) : ""];
    if (includes(view, "jury")) lines.push(`Juries: ${j}`);
    if (includes(view, "tele")) lines.push(`Televote: ${ct.teleStep[c] <= step ? t : "not revealed yet"}`);
    return lines.filter(Boolean).join("<br/>");
  };
  const set = (kind: Kind) => ({
    seriesname: kind === "jury" ? "Juries" : "Televote",
    color: kind === "jury" ? JURY[mode] : TELE[mode],
    data: order.map((c) => ({ value: String(kind === "jury" ? ct.juryAt[step][c] : ct.teleAt[step][c]), alpha: alpha(c), toolText: tip(c) })),
  });
  const kinds: Kind[] = view === "both" ? ["jury", "tele"] : [view];
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showValues: view === "both" ? "0" : "1",
      showSum: view === "both" ? "1" : "0",
      sumFontColor: INK[mode],
      valueFontColor: INK[mode],
      valueFontSize: "11",
      showYAxisValues: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      plotSpacePercent: "24",
      chartLeftMargin: "2",
      chartRightMargin: "10",
      chartTopMargin: "0",
      // Room for the FusionCharts credit line under the last bar.
      chartBottomMargin: "26",
      labelFontSize: narrow ? "11" : "12",
      labelFontColor: INK[mode],
      maxLabelWidthPercent: "40",
      yAxisMinValue: "0",
      // Headroom for the total at the end of the longest bar. An all-zero board needs a range too, or it draws NaN positions.
      yAxisMaxValue: String(Math.max(12, Math.ceil((Math.max(...order.map((x) => scoresAt(ct, step, view)[x])) * 1.14) / 25) * 25)),
      showToolTip: "1",
      plotHighlightEffect: "0",
      // The cross-line hides itself on a 20 ms timer that throws if the chart is redrawn for a new theme in between.
      drawCrossLine: "0",
    },
    categories: [{ category: order.map((c) => ({ label: label(c) })) }],
    dataset: kinds.map(set),
  };
}

/* Score progression of the current top 5 across the voting order. */

const LINE_COLORS: Pair[] = [
  { dark: "#ff6b9d", light: "#d6336c" },
  { dark: "#8a6cff", light: "#6d4bff" },
  { dark: "#5fdcc0", light: "#0b8a75" },
  { dark: "#f5a623", light: "#b86e00" },
  { dark: "#5b8def", light: "#2f62c9" },
];

/** A stable colour for each act: the five acts that finish highest keep the same colour all evening. */
function lineColorOf(ct: Contest): Map<number, number> {
  const end = standings(ct, ct.steps.length - 1, "both");
  return new Map(end.map((c, i) => [c, i % LINE_COLORS.length]));
}

function stepLabel(ct: Contest, step: number): string {
  const s = ct.steps[step];
  if (s.kind === "jury") return `${possessive(COUNTRIES[s.voter].name)} jury`;
  if (s.kind === "tele") return `${possessive(COUNTRIES[s.finalist].name)} televote`;
  return s.kind === "final" ? "Result" : s.kind === "break" ? "The juries" : "Start";
}

/** The current top 5 and the colour each one's line takes. */
export function progressionSeries(ct: Contest, step: number, view: View, mode: ChartMode): { c: number; color: string }[] {
  const colors = lineColorOf(ct);
  const used = new Set<number>();
  return standings(ct, step, view)
    .slice(0, 5)
    .map((c) => {
      let ci = colors.get(c) ?? 0;
      while (used.has(ci)) ci = (ci + 1) % LINE_COLORS.length;
      used.add(ci);
      return { c, color: LINE_COLORS[ci][mode] };
    });
}

export function progressionSource(ct: Contest, step: number, view: View, mode: ChartMode, narrow: boolean) {
  const last = ct.steps.length - 2;
  const cats: object[] = [];
  for (let k = 0; k <= last; k++) {
    const s = ct.steps[k];
    if (k === ct.juryEnd) cats.push({ vline: "true", label: "Televote", color: MUTED[mode], alpha: "60", dashed: "1", labelPosition: "0", labelHAlign: "left", showLabelBorder: "0", showLabelBackground: "0" });
    cats.push({ label: s.kind === "jury" ? COUNTRIES[s.voter].code : s.kind === "tele" ? COUNTRIES[s.finalist].code : s.kind === "start" ? "Start" : "" });
  }
  const dataset = progressionSeries(ct, step, view, mode).map(({ c, color }) => {
    return {
      seriesname: COUNTRIES[c].name,
      color,
      anchorBgColor: color,
      anchorBorderColor: color,
      data: Array.from({ length: last + 1 }, (_, k) => {
        if (k > step) return {};
        const s = scoresAt(ct, k, view)[c];
        return { value: String(s), toolText: `<b>${esc(COUNTRIES[c].name)}</b><br/>${s} points after ${esc(stepLabel(ct, k).toLowerCase().replace(/^./, (x) => x))}` };
      }),
    };
  });
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      // The key is drawn in HTML under the chart, clear of the FusionCharts credit line.
      showLegend: "0",
      drawAnchors: "1",
      anchorRadius: "2",
      anchorBorderThickness: "0",
      lineThickness: "2.2",
      showLabels: "1",
      labelStep: narrow ? "8" : "4",
      labelFontSize: "10",
      yAxisMinValue: "0",
      ...(step === 0 ? { yAxisMaxValue: "12" } : {}),
      numDivLines: "3",
      vLineLabelColor: MUTED[mode],
      xAxisName: narrow ? "" : "Voting order",
      yAxisName: narrow ? "" : "Points",
      chartTopMargin: "8",
      drawCrossLine: "0",
      showToolTip: "1",
    },
    categories: [{ category: cats }],
    dataset,
  };
}

/* Who gave 12 points to whom. */

export function chordSource(ct: Contest, step: number, view: View, mode: ChartMode, narrow: boolean) {
  const twelves = twelvesAt(ct, step, view);
  const merged = new Map<string, { v: number; c: number; kinds: Kind[] }>();
  for (const [v, c, kind] of twelves) {
    const key = `${v}>${c}`;
    const m = merged.get(key);
    if (m) m.kinds.push(kind);
    else merged.set(key, { v, c, kinds: [kind] });
  }
  const used = new Set<number>();
  for (const m of merged.values()) {
    used.add(m.v);
    used.add(m.c);
  }
  const blocOrder = new Map(BLOCS.map((b, i) => [b.id, i]));
  const nodes = [...used].sort((a, b) => (blocOrder.get(COUNTRIES[a].bloc) ?? 0) - (blocOrder.get(COUNTRIES[b].bloc) ?? 0) || a - b);
  // A node's arc grows with every 12 it gives or gets. Arcs too short for a two-letter code go unlabelled
  // rather than cut to one letter; their tooltip still names them.
  const given = new Array<number>(N).fill(0);
  const got = new Array<number>(N).fill(0);
  for (const m of merged.values()) {
    given[m.v] += m.kinds.length;
    got[m.c] += m.kinds.length;
  }
  const all = twelves.length * 2;
  const sets = (n: number) => `${n} ${n === 1 ? "set" : "sets"}`;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      nodeThickness: narrow ? "8" : "12",
      nodeLabelPosition: "outside",
      nodeLabelFontSize: narrow ? "9" : "11",
      nodeLabelColor: INK[mode],
      textOutline: "0",
      linkAlpha: "45",
      linkHoverAlpha: "85",
      linkBorderAlpha: "0",
      nodeSpacing: "2",
      chordRadius: narrow ? "78" : "84",
      useEllipsesOnOverflow: "0",
      showToolTip: "1",
      plotToolText: "$fromLabel to $toLabel",
    },
    nodes: nodes.map((c) => ({
      label: COUNTRIES[c].code,
      color: BLOC_COLOR[COUNTRIES[c].bloc][mode],
      showLabel: (given[c] + got[c]) / all >= (narrow ? 0.045 : 0.03) ? "1" : "0",
      tooltext: `<b>${esc(COUNTRIES[c].name)}</b><br/>Got ${sets(got[c])} of 12<br/>Gave ${sets(given[c])} of 12`,
    })),
    links: [...merged.values()].map((m) => ({
      from: COUNTRIES[m.v].code,
      to: COUNTRIES[m.c].code,
      value: String(12 * m.kinds.length),
      tooltext: `<b>${esc(COUNTRIES[m.v].name)} to ${esc(COUNTRIES[m.c].name)}</b><br/>12 points from the ${m.kinds.map(kindWord).join(" and the ")}`,
    })),
  };
}

/** Finalists with the most sets of 12 so far. */
export function mostTwelves(ct: Contest, step: number, view: View): { c: number; n: number } | null {
  const count = new Array<number>(N).fill(0);
  for (const [, c] of twelvesAt(ct, step, view)) count[c]++;
  let best = -1;
  for (const f of FINALISTS) if (best < 0 || count[f] > count[best]) best = f;
  return best >= 0 && count[best] > 0 ? { c: best, n: count[best] } : null;
}
