import { DASH_CHART_TEXT } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { FULL_TIME, minuteLabel, type Match, type Side } from "@/components/dashboards/MatchDay.engine";
import { RADAR_AXES, type Network } from "@/components/dashboards/MatchDay.stats";

export const SIDE_COLOR = ["#6d4bff", "#ff7a59"] as const;
/** Text on each side's colour at 4.5:1 or more: white on violet, ink on orange. */
export const SIDE_INK = ["#ffffff", "#14161d"] as const;
const PITCH_MARGIN = 12;

const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
const PITCH: Record<ChartMode, { grass: string; line: string; lineAlpha: string; text: string; ink: string; surface: string }> = {
  dark: { grass: "#122019", line: "#ffffff", lineAlpha: "32", text: "#8fb3a0", ink: "#ffffff", surface: "#14161d" },
  // The text green is 4.6:1 on the grass, for the 12 px team names.
  light: { grass: "#eef6f0", line: "#3f7a58", lineAlpha: "42", text: "#4d7760", ink: "#14161d", surface: "#ffffff" },
};

export function pitchHeight(width: number): number {
  return Math.round(((width - PITCH_MARGIN * 2) * 68) / 105) + PITCH_MARGIN * 2;
}

function f(n: number): string {
  return n.toFixed(1);
}

interface Geo {
  w: number;
  h: number;
  px: (x: number) => string;
  py: (y: number) => string;
  scale: number;
}

function geo(width: number, height: number): Geo {
  const w = width - PITCH_MARGIN * 2;
  const h = height - PITCH_MARGIN * 2;
  return { w, h, px: (x) => `$canvasStartX+${f((x / 100) * w)}`, py: (y) => `$canvasEndY-${f((y / 100) * h)}`, scale: Math.min(1.25, Math.max(0.6, w / 640)) };
}

function frameChart(mode: ChartMode) {
  const p = PITCH[mode];
  return {
    ...chartSkin(mode),
    ...DASH_CHART_TEXT,
    animation: "0",
    showLegend: "0",
    chartLeftMargin: String(PITCH_MARGIN),
    chartRightMargin: String(PITCH_MARGIN),
    chartTopMargin: String(PITCH_MARGIN),
    chartBottomMargin: String(PITCH_MARGIN),
    canvasPadding: "0",
    canvasBgColor: p.grass,
    canvasBgAlpha: "100",
    xAxisMinValue: "0",
    xAxisMaxValue: "100",
    yAxisMinValue: "0",
    yAxisMaxValue: "100",
    adjustDiv: "0",
    numDivLines: "0",
    numVDivLines: "0",
    divLineAlpha: "0",
    vDivLineAlpha: "0",
    showYAxisValues: "0",
    showXAxisValues: "0",
    showLabels: "0",
    showXAxisLine: "0",
    showYAxisLine: "0",
    showZeroPlane: "0",
    showVZeroPlane: "0",
    showLimits: "0",
    showVLimits: "0",
    drawCrossLine: "0",
  };
}

function markings(mode: ChartMode, g: Geo, above: boolean) {
  const p = PITCH[mode];
  const alpha = above ? String(Math.round(Number(p.lineAlpha) * 1.6)) : p.lineAlpha;
  const mx = (m: number) => (m / 105) * g.w;
  const my = (m: number) => (m / 68) * g.h;
  const left = (dx: number) => `$canvasStartX+${f(dx)}`;
  const right = (dx: number) => `$canvasEndX-${f(dx)}`;
  const mid = (dy: number) => (dy >= 0 ? `$canvasCenterY+${f(dy)}` : `$canvasCenterY-${f(-dy)}`);
  const stroke = { color: p.grass, alpha: "0", showBorder: "1", borderColor: p.line, borderAlpha: alpha, borderThickness: "1.2" };
  const arc = (x: string, y: string, r: number, startAngle: number, endAngle: number) => ({
    type: "circle",
    x,
    y,
    radius: f(r),
    innerRadius: f(Math.max(0, r - 1.2)),
    startAngle: String(startAngle),
    endAngle: String(endAngle),
    color: p.line,
    alpha,
    showBorder: "0",
  });
  const spot = (x: string, y: string) => ({ type: "circle", x, y, radius: "2", color: p.line, alpha, showBorder: "0" });
  const box = (side: 0 | 1, depth: number, half: number) => {
    const edge = side === 0 ? left : right;
    return { type: "rectangle", x: edge(0), y: mid(-my(half)), toX: edge(mx(depth)), toY: mid(my(half)), ...stroke };
  };
  const dAngle = (Math.acos((16.5 - 11) / 9.15) * 180) / Math.PI;
  return {
    id: "pitch",
    showBelow: above ? "0" : "1",
    items: [
      arc("$canvasCenterX", "$canvasCenterY", my(9.15), 0, 360),
      spot("$canvasCenterX", "$canvasCenterY"),
      arc(left(mx(11)), "$canvasCenterY", my(9.15), -dAngle, dAngle),
      arc(right(mx(11)), "$canvasCenterY", my(9.15), 180 - dAngle, 180 + dAngle),
      box(0, 16.5, 20.16),
      box(1, 16.5, 20.16),
      box(0, 5.5, 9.16),
      box(1, 5.5, 9.16),
      spot(left(mx(11)), "$canvasCenterY"),
      spot(right(mx(11)), "$canvasCenterY"),
      { type: "line", x: "$canvasCenterX", y: "$canvasStartY", toY: "$canvasEndY", color: p.line, alpha, thickness: "1.2" },
      { type: "rectangle", x: "$canvasStartX", y: "$canvasStartY", toX: "$canvasEndX", toY: "$canvasEndY", ...stroke },
    ],
  };
}

function caption(mode: ChartMode, g: Geo, text: string, x: number, align: "left" | "right") {
  return { type: "text", text, x: g.px(x), y: "$canvasStartY+12", align, fontSize: "12", font: FONT, fillColor: PITCH[mode].text, bold: "1" };
}

export interface ShotLookup {
  dataSource: Record<string, unknown>;
  lookup: string[][];
}

/** Real attempts, sized by outcome. Positions are approximate, placed from where the commentary says each shot was taken. */
export function shotMapSource(mode: ChartMode, match: Match, minute: number, width: number, height: number, selected: string | null): ShotLookup {
  const g = geo(width, height);
  const p = PITCH[mode];
  const shots = match.shots.filter((s) => s.minute <= minute);
  const at = (side: Side, x: number, y: number) => (side === 0 ? { x, y } : { x: 100 - x, y: 100 - y });
  const lookup: string[][] = [[]];
  const size = (outcome: string) => (outcome === "Goal" ? 0.5 : outcome === "Saved" ? 0.24 : 0.12);
  const radius = (outcome: string) => Math.sqrt(size(outcome)) * (Math.min(g.w, g.h) / 8) * 0.9;
  const series = ([0, 1] as Side[]).flatMap((side) =>
    [false, true].map((onTarget) => {
      const list = shots.filter((s) => s.side === side && (s.outcome === "Goal" || s.outcome === "Saved") === onTarget);
      lookup.push(list.map((s) => s.player));
      return {
        seriesname: `${match.teams[side].name} ${onTarget ? "on target" : "off target or blocked"}`,
        color: SIDE_COLOR[side],
        alpha: onTarget ? "100" : "42",
        plotBorderColor: onTarget ? p.ink : SIDE_COLOR[side],
        plotBorderAlpha: "100",
        plotBorderThickness: onTarget ? "2" : "1",
        data: list.map((s) => {
          const pt = at(side, s.x, s.y);
          const who = match.players[s.player];
          const dim = selected !== null && selected !== s.player;
          return {
            x: f(pt.x),
            y: f(pt.y),
            z: size(s.outcome).toFixed(2),
            alpha: dim ? "14" : onTarget ? "100" : "45",
            toolText: `<b>${who.name}</b> #${who.number}{br}${s.label}, ${s.body}{br}${s.outcome}`,
          };
        }),
      };
    }),
  );
  const tags = shots
    .filter((s) => s.outcome === "Goal")
    .map((s) => {
      const pt = at(s.side, s.x, s.y);
      return { type: "text", text: s.label, x: g.px(pt.x), y: `${g.py(pt.y)}-${f(radius(s.outcome) + 9)}`, fontSize: "12", font: FONT, bold: "1", fillColor: p.ink };
    });
  return {
    lookup,
    dataSource: {
      chart: { ...frameChart(mode), bubbleScale: "0.9", minBubbleRadius: "3", clipBubbles: "1", showValues: "0", plotFillHoverAlpha: "100" },
      categories: [{ category: [] }],
      dataset: [{ seriesname: "scale", color: p.grass, alpha: "0", plotBorderAlpha: "0", data: [{ x: "0", y: "0", z: "1", toolText: " " }] }, ...series],
      annotations: {
        autoScale: "0",
        groups: [
          markings(mode, g, false),
          { id: "labels", showBelow: "1", items: [caption(mode, g, `${match.teams[1].name} attack  ←`, 2, "left"), caption(mode, g, `→  ${match.teams[0].name} attack`, 98, "right")] },
          { id: "tags", showBelow: "0", items: tags },
        ],
      },
    },
  };
}

export function networkSource(mode: ChartMode, match: Match, side: Side, net: Network, width: number, height: number, selected: string | null) {
  const g = geo(width, height);
  const p = PITCH[mode];
  const color = SIDE_COLOR[side];
  const maxCount = Math.max(1, ...net.nodes.map((n) => n.count));
  const maxLink = Math.max(1, ...net.links.map((l) => l.count));
  const threshold = Math.max(3, maxLink * 0.18);
  const links = net.links.filter((l) => l.count >= threshold);
  return {
    chart: {
      ...frameChart(mode),
      viewMode: "1",
      enableLink: "0",
      showToolTip: "1",
      baseFontColor: "#ffffff",
      baseFontSize: String(Math.max(12, Math.round(12 * g.scale))),
      plotBorderColor: p.surface,
      plotBorderThickness: "1.5",
      plotBorderAlpha: "100",
      showPlotBorder: "1",
    },
    dataset: [
      {
        data: net.nodes.map((n) => {
          const who = match.players[n.id];
          const r = (10 + Math.sqrt(n.count / maxCount) * 9) * Math.max(0.85, g.scale);
          const dim = selected !== null && selected !== n.id && selected.startsWith(`${side}-`);
          return {
            id: n.id,
            x: f(n.x),
            y: f(n.y),
            label: String(n.number),
            color: selected === n.id ? p.ink : color,
            alpha: dim ? "45" : "100",
            shape: n.sub ? "rect" : "circle",
            radius: f(r),
            width: f(r * 1.8),
            height: f(r * 1.8),
            toolText: `<b>${who.name}</b> #${who.number}{br}${who.group}, ${n.count} touches in passes`,
          };
        }),
      },
    ],
    connectors: !links.length
      ? []
      : [
      {
        stdThickness: String(g.scale),
        connector: links.map((l) => ({
          from: l.a,
          to: l.b,
          color,
          alpha: String(Math.round(18 + (l.count / maxLink) * 50)),
          strength: f(0.6 + (l.count / maxLink) * 6),
          arrowAtStart: "0",
          arrowAtEnd: "0",
          toolText: `${match.players[l.a].name} and ${match.players[l.b].name}{br}${l.count} passes`,
        })),
      },
        ],
    annotations: { autoScale: "0", groups: [markings(mode, g, false), { id: "dir", showBelow: "1", items: [caption(mode, g, "Attack  →", 98, "right")] }] },
  };
}

/** Ticks whose clock reads a round quarter hour, for axis labels: 15', 30' and so on, added time skipped. */
const QUARTERS = new Set(Array.from({ length: FULL_TIME + 1 }, (_, i) => i).filter((i) => /^(15|30|45|60|75|90|105|120)'$/.test(minuteLabel(i))));

export function momentumSource(mode: ChartMode, match: Match, minute: number) {
  const values = match.momentum.slice(1, minute + 1);
  const sorted = match.momentum.map((v) => Math.abs(v)).sort((a, b) => a - b);
  const top = Math.max(20, sorted[Math.floor(sorted.length * 0.95)] * 1.3);
  const goals = match.shots.filter((s) => s.outcome === "Goal" && s.minute <= minute);
  const ink = mode === "dark" ? "#e8ebf2" : "#14161d";
  const data = Array.from({ length: FULL_TIME }, (_, i) => {
    const v = values[i];
    const label = minuteLabel(i + 1);
    const showLabel = QUARTERS.has(i + 1) ? "1" : "0";
    const bar: Record<string, string> =
      v === undefined
        ? { label, showLabel }
        : {
            label,
            showLabel,
            value: Math.max(-top, Math.min(top, v)).toFixed(1),
            color: v >= 0 ? SIDE_COLOR[0] : SIDE_COLOR[1],
            toolText: `${label}, ${v >= 0 ? match.teams[0].name : match.teams[1].name} on top`,
          };
    const lines = goals
      .filter((s) => s.minute === i + 1)
      .map((s) => ({ vline: "true", lineposition: "0.5", color: SIDE_COLOR[s.side], alpha: "90", thickness: "1.5", dashed: "1", dashLen: "3", dashGap: "3", label: `${s.score[0]}–${s.score[1]}`, labelPosition: "0", labelHAlign: "center", labelVAlign: "top", labelFontColor: ink }));
    return [bar, ...lines];
  }).flat();
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      showLegend: "0",
      chartTopMargin: "14",
      chartLeftMargin: "4",
      chartRightMargin: "8",
      // Room in the bottom 30 px for the trial watermark, clear of axis labels and data.
      chartBottomMargin: "30",
      yAxisMinValue: String(-Math.ceil(top)),
      yAxisMaxValue: String(Math.ceil(top)),
      numDivLines: "1",
      showYAxisValues: "0",
      labelStep: "1",
      labelDisplay: "none",
      rotateLabels: "0",
      plotSpacePercent: "18",
      showZeroPlane: "1",
      zeroPlaneColor: ink,
      zeroPlaneAlpha: "25",
      drawCrossLine: "0",
      plotToolText: "$label, $dataValue",
    },
    data,
  };
}

export function radarSource(mode: ChartMode, side: Side, values: { player: number[]; average: number[] }, name: string) {
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      showLegend: "0",
      chartTopMargin: "4",
      chartBottomMargin: "4",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      numDivLines: "3",
      showYAxisValues: "0",
      radarBorderColor: mode === "dark" ? "#353b4a" : "#cdd4e0",
      radarSpikeColor: mode === "dark" ? "#353b4a" : "#cdd4e0",
      radarFillColor: mode === "dark" ? "#14161d" : "#ffffff",
      plotFillAlpha: "30",
      drawAnchors: "1",
      anchorRadius: "3",
      plotToolText: "$seriesName, $label",
    },
    categories: [{ category: RADAR_AXES.map((label) => ({ label })) }],
    dataset: [
      { seriesname: "Positional average", color: "#8990a2", alpha: "12", data: values.average.map((v) => ({ value: v.toFixed(0) })) },
      { seriesname: name, color: SIDE_COLOR[side], alpha: "35", data: values.player.map((v) => ({ value: v.toFixed(0) })) },
    ],
  };
}
