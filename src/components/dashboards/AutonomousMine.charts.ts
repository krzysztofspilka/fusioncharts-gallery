import { toneHex } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  CRUSHERS,
  MAP_H,
  MAP_W,
  MINES,
  PITS,
  RAIL_KM,
  RAIL_LINKS,
  RAIL_NODES,
  railNode,
  railPoint,
  SHOVELS,
  TRUCKS,
  UNIT_M,
} from "@/components/dashboards/AutonomousMine.geo";
import {
  clock,
  FE_BAND,
  FE_LIMIT,
  FE_TARGET,
  FLEET,
  type Frame,
  MAP_LABEL,
  MAP_STATES,
  type MapState,
  type MineSim,
  NOMINAL_PAYLOAD,
  OVER_LOAD,
  PARTS,
  PLAN_RATE,
  type Sample,
  sensorScore,
  SENSORS,
  shiftStart,
  stamp,
  TARGET_PARTS,
  TICK_MS,
  truckHealth,
  UNDER_LOAD,
} from "@/components/dashboards/AutonomousMine.sim";

/* Colours -------------------------------------------------------------------------------------- */

const pick = (dark: string, light: string) => ({ dark, light });

/** Truck states share these colours on the map, the cycle breakdown and the legend. */
export const STATE_COLOR: Record<MapState, Record<ChartMode, string>> = {
  loaded: pick("#5fdcc0", "#0b9b83"),
  empty: pick("#7d9bff", "#3f63e0"),
  queue: pick("#b9a8ff", "#6d4bff"),
  load: pick("#e879f9", "#b535c8"),
  dump: pick("#9098aa", "#6a7186"),
  stopped: pick("#f5a623", "#e08e0b"),
  fault: pick("#ff5d6c", "#e5384c"),
};

/** Marker shapes: never colour alone. Sides 0 is a circle. */
export const STATE_SHAPE: Record<MapState, { sides: number; angle: number; hollow?: boolean; r: number }> = {
  loaded: { sides: 0, angle: 0, r: 5.4 },
  empty: { sides: 0, angle: 0, hollow: true, r: 4.8 },
  queue: { sides: 3, angle: 90, r: 6.4 },
  load: { sides: 4, angle: 90, r: 6.4 },
  dump: { sides: 4, angle: 45, r: 5.6 },
  stopped: { sides: 5, angle: 90, r: 6.6 },
  fault: { sides: 8, angle: 22.5, r: 8.5 },
};

export const PART_COLOR = [STATE_COLOR.queue, STATE_COLOR.load, STATE_COLOR.loaded, STATE_COLOR.dump, STATE_COLOR.empty];
export const FLEET_COLOR = [pick("#5fdcc0", "#0b9b83"), pick("#b9a8ff", "#6d4bff"), pick("#f5a623", "#e08e0b"), pick("#6b7385", "#9aa1b2")];
export const MINE_COLOR = [pick("#9a7dff", "#6d4bff"), pick("#1aa892", "#0fa38f"), pick("#e07a3a", "#e0752d"), pick("#2b78d0", "#2f87e0")];
export const CRUSHER_COLOR = [MINE_COLOR[0], pick("#c9b8ff", "#9f86ff"), MINE_COLOR[1], MINE_COLOR[2], MINE_COLOR[3]];

export const ink = (mode: ChartMode) => (mode === "dark" ? "#e8ebf2" : "#14161d");
const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");
const muted = (mode: ChartMode) => (mode === "dark" ? "#9098aa" : "#5a6175");
const road = (mode: ChartMode) => (mode === "dark" ? "#3a4152" : "#c3c9d6");
const benchColor = (mode: ChartMode) => (mode === "dark" ? "#2a2f3c" : "#e1e4ec");
const n1 = (v: number) => v.toFixed(1);
const n2 = (v: number) => v.toFixed(2);

const quiet = (mode: ChartMode) => ({ ...chartSkin(mode), animation: "0", showLegend: "0" });

/* Pit map -------------------------------------------------------------------------------------- */

export interface Selection {
  kind: "truck" | "shovel";
  i: number;
}

/**
 * The pit as a scatter chart in map units. Benches, haul roads and ramps are datasets drawn as
 * lines with no markers; shovels, crushers and trucks are shaped markers on top. FusionMaps has
 * no definition for a pit, so the scatter chart is the site map.
 */
export function pitSource(s: MineSim, frame: Frame, pit: number, mode: ChartMode, narrow: boolean, sel: Selection | null) {
  const geo = PITS[pit];
  const def = MINES[pit];
  const scale = narrow ? 0.7 : 1;
  const lineSet = (id: string, pts: { x: number; y: number }[], color: string, thick: number, alpha: string, dashed = false, tip = "") => ({
    seriesname: id,
    drawLine: "1",
    color,
    lineThickness: String(thick),
    alpha,
    dashed: dashed ? "1" : "0",
    lineDashLen: "5",
    lineDashGap: "4",
    anchorRadius: "0",
    anchorAlpha: "0",
    showHoverEffect: "0",
    data: pts.map((p) => ({ x: n2(p.x), y: n2(p.y), toolText: tip || " " })),
  });
  const routes = frame.routes;
  const lines = geo.lines.map((l) => {
    if (l.kind === "bench") return lineSet(l.id, l.pts, benchColor(mode), 1.5, "100", false, "Pit bench");
    if (l.kind === "dump") return lineSet(l.id, l.pts, road(mode), 1, "90", true, "Waste dump");
    const usedSouth = SHOVELS.some((x, si) => x.mine === pit && x.def.deep && routes[si] === 1);
    if (l.id === "south" || l.id === "north") return lineSet(l.id, l.pts, usedSouth ? STATE_COLOR.queue[mode] : road(mode), usedSouth ? 2.5 : 2, usedSouth ? "90" : "70", true, l.id === "south" ? "South ramp" : "Perimeter road");
    return lineSet(l.id, l.pts, road(mode), l.kind === "ramp" ? 4.5 : 3.5, "100", false, l.kind === "ramp" ? "Main ramp" : "Haul road");
  });

  // Trucks by state.
  const byState = MAP_STATES.map(() => [] as { i: number; x: number; y: number; payload: number }[]);
  TRUCKS.forEach((ref, i) => {
    if (ref.mine !== pit) return;
    const k = frame.pos[i * 4 + 2];
    if (k < 0) return;
    byState[k].push({ i, x: frame.pos[i * 4], y: frame.pos[i * 4 + 1], payload: frame.pos[i * 4 + 3] });
  });
  const trucks = MAP_STATES.map((st, k) => {
    const shape = STATE_SHAPE[st];
    const color = STATE_COLOR[st][mode];
    return {
      seriesname: MAP_LABEL[st],
      drawLine: "0",
      anchorSides: String(shape.sides),
      anchorStartAngle: String(shape.angle),
      anchorRadius: n1(shape.r * scale),
      anchorBgColor: color,
      anchorBgAlpha: shape.hollow ? "0" : "100",
      anchorBorderColor: shape.hollow ? color : surface(mode),
      anchorBorderThickness: shape.hollow ? "2" : "1",
      anchorAlpha: "100",
      data: byState[k].map((p) => {
        const live = s.trucks[p.i];
        const extra = st === "fault" ? `{br}${live.why || "Fault"}` : st === "stopped" ? `{br}${live.stop === 2 ? "Stopped for a manned vehicle" : "Stopped behind a fault"}` : "";
        return {
          id: `truck-${p.i}`,
          x: n2(p.x),
          y: n2(p.y),
          toolText: `<b>${TRUCKS[p.i].name}</b>{br}${MAP_LABEL[st]}${p.payload > 0 ? `, ${Math.round(p.payload)} t` : ""}{br}Shovel ${SHOVELS[TRUCKS[p.i].shovel].name}${extra}{br}Click for its cycles and sensors`,
        };
      }),
    };
  });

  const fault = byState[MAP_STATES.indexOf("fault")];
  const shovels = SHOVELS.map((x, si) => ({ x, si })).filter(({ x }) => x.mine === pit);
  const selPoint = (() => {
    if (!sel) return null;
    if (sel.kind === "shovel" && SHOVELS[sel.i].mine === pit) return geo.shovels[SHOVELS[sel.i].local].pos;
    if (sel.kind === "truck" && TRUCKS[sel.i].mine === pit && frame.pos[sel.i * 4 + 2] >= 0) return { x: frame.pos[sel.i * 4], y: frame.pos[sel.i * 4 + 1] };
    return null;
  })();

  return {
    chart: {
      ...quiet(mode),
      xAxisMinValue: "0",
      xAxisMaxValue: String(MAP_W),
      yAxisMinValue: "0",
      yAxisMaxValue: String(MAP_H),
      adjustDiv: "0",
      showYAxisValues: "0",
      showXAxisValues: "0",
      showLabels: "0",
      numDivLines: "0",
      numVDivLines: "0",
      divLineAlpha: "0",
      showVerticalDivLines: "0",
      showRegressionLine: "0",
      showZeroPlane: "0",
      showAlternateHGridColor: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      canvasPadding: "0",
      showHoverEffect: "1",
      drawCrossLine: "0",
      valueFontColor: ink(mode),
      valueFontSize: narrow ? "9" : "11",
      valueBgColor: surface(mode),
      valueBgAlpha: "70",
      showValues: "0",
    },
    categories: [{ category: [] }],
    dataset: [
      ...lines,
      {
        seriesname: "Fault halo",
        anchorRadius: n1(13 * scale),
        anchorBgAlpha: "0",
        anchorBorderColor: STATE_COLOR.fault[mode],
        anchorBorderThickness: "2",
        anchorAlpha: "70",
        showHoverEffect: "0",
        data: fault.map((p) => ({ x: n2(p.x), y: n2(p.y), toolText: `${TRUCKS[p.i].name} fault, route blocked` })),
      },
      {
        seriesname: "Crushers",
        showValues: "1",
        anchorSides: "6",
        anchorStartAngle: "90",
        anchorRadius: n1(9 * scale),
        anchorBgColor: ink(mode),
        anchorBorderColor: surface(mode),
        anchorBorderThickness: "2",
        data: geo.crushers.map((p, k) => {
          const c = CRUSHERS.findIndex((x) => x.mine === pit && x.dest === def.crushers[k]);
          return { x: n2(p.x), y: n2(p.y), displayValue: narrow ? `C${k + 1}` : `Crusher ${k + 1}`, valuePosition: "below", toolText: `<b>${CRUSHERS[c].name}</b>{br}${Math.round(s.crush[c]).toLocaleString("en-US")} t/h` };
        }),
      },
      {
        seriesname: "Waste dump",
        showValues: "1",
        anchorRadius: "1",
        anchorAlpha: "0",
        data: [{ x: n2(geo.dump.x), y: n2(geo.dump.y), displayValue: narrow ? "Dump" : "Waste dump", toolText: "Waste dump" }],
      },
      {
        seriesname: "Shovels",
        showValues: "1",
        anchorSides: "4",
        anchorStartAngle: "45",
        anchorRadius: n1(8 * scale),
        anchorBgColor: surface(mode),
        anchorBorderColor: ink(mode),
        anchorBorderThickness: "2.5",
        data: shovels.map(({ x, si }) => {
          const sh = s.shovels[si];
          const q = sh.queue.length + sh.held.length;
          return {
            id: `shovel-${si}`,
            x: n2(geo.shovels[x.local].pos.x),
            y: n2(geo.shovels[x.local].pos.y),
            displayValue: x.def.short,
            toolText: `<b>Shovel ${x.name}</b>{br}${x.def.ore ? `Ore, ${x.def.fe.toFixed(1)}% Fe` : "Waste"}{br}Queue ${q} trucks{br}Loading ${Math.round(sh.rate).toLocaleString("en-US")} t/h{br}Click for queue and loading rate`,
          };
        }),
      },
      ...trucks,
      ...(frame.lv && frame.lv.mine === pit
        ? [
            {
              seriesname: "Manned vehicle",
              showValues: "1",
              anchorSides: "3",
              anchorStartAngle: "270",
              anchorRadius: n1(7 * scale),
              anchorBgColor: STATE_COLOR.fault[mode],
              anchorBorderColor: surface(mode),
              anchorBorderThickness: "2",
              data: [{ x: n2(frame.lv.x), y: n2(frame.lv.y), displayValue: frame.lv.name, toolText: `<b>${frame.lv.name}</b>{br}Manned vehicle in an autonomous zone{br}Trucks within ${LV_M} m stopped` }],
            },
          ]
        : []),
      ...(selPoint
        ? [
            {
              seriesname: "Selected",
              anchorRadius: n1(12 * scale),
              anchorBgAlpha: "0",
              anchorBorderColor: ink(mode),
              anchorBorderThickness: "2",
              showHoverEffect: "0",
              data: [{ x: n2(selPoint.x), y: n2(selPoint.y), toolText: "Selected" }],
            },
          ]
        : []),
    ],
  };
}

const LV_M = 9 * UNIT_M;

/* Real-time charts: fleet state and crushers ----------------------------------------------------- */

const cadence = { refreshInterval: String(TICK_MS / 1000), updateInterval: String(TICK_MS / 2000) };

const streamChart = (mode: ChartMode) => ({
  ...quiet(mode),
  labelDisplay: "none",
  numDivLines: "4",
  yAxisMinValue: "0",
  chartLeftMargin: "2",
  chartRightMargin: "8",
  chartTopMargin: "10",
  showRealTimeValue: "0",
  drawAnchors: "0",
  anchorRadius: "0",
  showPlotBorder: "0",
  plotFillAlpha: "85",
  ...cadence,
});

/** Labels the first point in each `every`-minute slot, whatever the spacing of the points. */
const showLabel = (t: number, every: number, step = 1) => (((t % every) + every) % every < step ? "1" : "0");

function fleetValues(sample: Sample, mine: number | null): number[] {
  return [0, 1, 2, 3].map((k) => (mine === null ? sample.fleet.reduce((a, f) => a + f[k], 0) : sample.fleet[mine][k]));
}

/** Stacked from the bottom: the small states first, so their changes show against the axis. */
const FLEET_ORDER = [2, 1, 3, 0];

const stepOf = (points: { t: number }[]) => (points.length > 1 ? points[1].t - points[0].t : 1);

export function fleetSource(points: Sample[], mine: number | null, mode: ChartMode, narrow: boolean, every: number) {
  return {
    chart: {
      ...streamChart(mode),
      chartBottomMargin: "30",
      yAxisMaxValue: String(TRUCKS.filter((x) => mine === null || x.mine === mine).length),
      numDisplaySets: String(Math.max(2, points.length)),
      yAxisName: narrow ? "" : "Trucks",
      yAxisNameFontSize: "11",
      plotToolText: "$label, $seriesName<br><b>$dataValue</b> trucks",
    },
    categories: [{ category: points.map((p) => ({ label: clock(p.t), showLabel: showLabel(p.t, every, stepOf(points)) })) }],
    dataset: FLEET_ORDER.map((k) => ({ seriesname: FLEET[k], color: FLEET_COLOR[k][mode], data: points.map((p) => ({ value: String(fleetValues(p, mine)[k]) })) })),
  };
}

export function fleetFeed(p: Sample, mine: number | null, every: number): string {
  const v = fleetValues(p, mine);
  return `&label=${clock(p.t)}&showLabel=${showLabel(p.t, every)}&value=${FLEET_ORDER.map((k) => v[k]).join("|")}`;
}

export const crushersOf = (mine: number | null) => CRUSHERS.map((c, i) => ({ c, i })).filter(({ c }) => mine === null || c.mine === mine);

export function crusherSource(points: Sample[], mine: number | null, mode: ChartMode, narrow: boolean, every: number) {
  const list = crushersOf(mine);
  return {
    chart: {
      ...streamChart(mode),
      chartBottomMargin: "30",
      numDisplaySets: String(Math.max(2, points.length)),
      numberSuffix: "",
      formatNumberScale: "0",
      thousandSeparator: ",",
      yAxisName: narrow ? "" : "Tonnes an hour",
      yAxisNameFontSize: "11",
      lineThickness: "2",
      plotToolText: "$label, $seriesName<br><b>$dataValue</b> t/h",
    },
    categories: [{ category: points.map((p) => ({ label: clock(p.t), showLabel: showLabel(p.t, every, stepOf(points)) })) }],
    dataset: list.map(({ c, i }) => ({ seriesname: c.name, color: CRUSHER_COLOR[i][mode], data: points.map((p) => ({ value: String(Math.round(p.crush[i])) })) })),
  };
}

export function crusherFeed(p: Sample, mine: number | null, every: number): string {
  return `&label=${clock(p.t)}&showLabel=${showLabel(p.t, every)}&value=${crushersOf(mine)
    .map(({ i }) => Math.round(p.crush[i]))
    .join("|")}`;
}

/* Tonnes against plan (FusionTime) ------------------------------------------------------------- */

export const minesOf = (mine: number | null) => (mine === null ? MINES.map((_, i) => i) : [mine]);

export function tonnesSchema(mine: number | null) {
  return [{ name: "Time", type: "date", format: "%Y-%m-%d %H:%M" }, ...minesOf(mine).flatMap((m) => [{ name: MINES[m].name, type: "number" }, { name: `${MINES[m].name} plan`, type: "number" }])];
}

/** Cumulative tonnes in each shift, every 5 minutes, with the plan line. The live view runs the plan to the end of the shift. */
export function tonnesRows(samples: Sample[], from: number, to: number, mine: number | null, planTo: number): (string | number | null)[][] {
  const rows: (string | number | null)[][] = [];
  const first = samples[0].t;
  const list = minesOf(mine);
  for (let t = Math.ceil(from / 5) * 5; t <= planTo; t += 5) {
    const i = t - first;
    // A row on a shift change closes the shift that just ended.
    const edge = t === shiftStart(t) && t > from;
    const j = edge ? i - 1 : i;
    const sample = t <= to && j >= 0 && j < samples.length ? samples[j] : null;
    const into = edge ? 720 : t - shiftStart(t);
    rows.push([stamp(t), ...list.flatMap((m) => [sample ? Math.round(sample.shift[m] / 100) / 10 : null, Math.round(((PLAN_RATE[m] / 60) * into) / 100) / 10])]);
  }
  return rows;
}

export function tonnesSource(table: unknown, mine: number | null, mode: ChartMode, narrow: boolean, now: number | null) {
  const text = { "font-family": "Inter, system-ui, sans-serif", fill: muted(mode), "font-size": narrow ? "10px" : "11px" };
  const list = minesOf(mine);
  return {
    data: table,
    chart: {
      theme: "fusion",
      animation: "0",
      paletteColors: list.flatMap((m) => [MINE_COLOR[m][mode], MINE_COLOR[m][mode]]).join(","),
      style: {
        background: { fill: surface(mode) },
        canvas: { fill: surface(mode), "stroke-width": 0 },
      },
    },
    caption: { text: "" },
    legend: { enabled: 0 },
    navigator: { enabled: 0 },
    extensions: { standardRangeSelector: { enabled: "0" }, customRangeSelector: { enabled: "0" }, standardrangeselector: { enabled: "0" }, customrangeselector: { enabled: "0" } },
    tooltip: {
      outputTimeFormat: { minute: "%a %H:%M", hour: "%a %H:%M" },
      style: {
        container: { "background-color": mode === "dark" ? "#1b1e27" : "#14161d", border: `1px solid ${mode === "dark" ? "#353b4a" : "#14161d"}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": "Inter, system-ui, sans-serif", "font-size": "12px", color: mode === "dark" ? "#e8ebf2" : "#ffffff" },
        header: { "font-family": "Inter, system-ui, sans-serif", "font-size": "12px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
    yAxis: [
      {
        plot: list.flatMap((m) => [
          { value: MINES[m].name, type: "line", style: { line: { "stroke-width": 2.2 } } },
          { value: `${MINES[m].name} plan`, type: "line", style: { line: { "stroke-width": 1.4, "stroke-dasharray": "5 4", opacity: 0.75 } } },
        ]),
        title: narrow ? "" : "Thousand tonnes this shift",
        min: 0,
        style: { title: text, "tick-text": text },
      },
    ],
    xAxis: {
      plot: "Time",
      timemarker: now === null ? [] : [{ start: stamp(now), label: "Now", timeFormat: "%Y-%m-%d %H:%M", style: { marker: { fill: ink(mode), stroke: ink(mode), opacity: 0.12 } } }],
      style: { "tick-text": text },
    },
  };
}

/* Haul cycle breakdown ------------------------------------------------------------------------- */

export interface CycleRow {
  label: string;
  parts: number[];
  n: number;
}

/** Average cycle by phase over the last hour: by route for one mine, by mine for all. */
export function cycleRows(s: MineSim, at: number, mine: number | null): CycleRow[] {
  const keys = mine === null ? MINES.map((_, m) => ({ label: MINES[m].name, ok: (c: { mine: number }) => c.mine === m })) : SHOVELS.map((x, si) => ({ x, si })).filter(({ x }) => x.mine === mine).map(({ x, si }) => ({ label: `${x.def.short} to ${x.def.dest === "D" ? "dump" : x.def.dest === "K1" ? "crusher 1" : "crusher 2"}`, ok: (c: { shovel: number }) => c.shovel === si }));
  return keys.map((k) => {
    const list = s.recent.filter((c) => c.t > at - 60 && c.t <= at && k.ok(c));
    const parts = [0, 0, 0, 0, 0];
    list.forEach((c) => c.parts.forEach((v, j) => (parts[j] += v)));
    return { label: k.label, parts: parts.map((v) => (list.length ? v / list.length : 0)), n: list.length };
  });
}

export function cycleSource(rows: CycleRow[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...quiet(mode),
      chartBottomMargin: "30",
      numberSuffix: " min",
      decimals: "1",
      forceDecimals: "1",
      plotSpacePercent: "38",
      showSum: "1",
      sumFontColor: ink(mode),
      divLineAlpha: mode === "dark" ? "8" : "10",
      numDivLines: "4",
      chartLeftMargin: "2",
      chartRightMargin: "12",
      labelFontSize: narrow ? "10" : "11",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "1",
      plotBorderAlpha: "100",
      plotToolText: "$label, $seriesName<br><b>$dataValue</b> on average",
    },
    categories: [{ category: rows.map((r) => ({ label: r.label })) }],
    dataset: PARTS.map((name, j) => ({ seriesname: name, color: PART_COLOR[j][mode], data: rows.map((r) => ({ value: r.n ? n2(r.parts[j]) : "" })) })),
  };
}

/* Cycle time bridge ---------------------------------------------------------------------------- */

export function bridgeParts(s: MineSim, mine: number | null): { target: number[]; today: number[]; n: number } {
  const list = mine === null ? MINES.map((_, m) => m) : [mine];
  let n = 0;
  const sums = [0, 0, 0, 0, 0];
  const target = [0, 0, 0, 0, 0];
  list.forEach((m) => {
    const p = s.pits[m];
    n += p.dayN;
    p.daySums.forEach((v, k) => (sums[k] += v));
    TARGET_PARTS[m].forEach((v, k) => (target[k] += v * p.dayN));
  });
  return { target: target.map((v) => (n ? v / n : 0)), today: sums.map((v) => (n ? v / n : 0)), n };
}

export function bridgeSource(b: { target: number[]; today: number[] }, mode: ChartMode, narrow: boolean) {
  const total = b.target.reduce((a, v) => a + v, 0);
  const today = b.today.reduce((a, v) => a + v, 0);
  const lo = Math.max(0, Math.floor(Math.min(total, today)) - 4);
  const hi = Math.ceil(Math.max(total, today) + 0.6);
  const short = ["Queue", "Loading", "Loaded haul", "Dumping", "Empty return"];
  return {
    chart: {
      ...quiet(mode),
      chartBottomMargin: "30",
      numberSuffix: " min",
      decimals: "1",
      forceDecimals: "1",
      showValues: "1",
      valueFontColor: ink(mode),
      showSumAtEnd: "0",
      connectorDashed: "1",
      connectorColor: muted(mode),
      connectorAlpha: "60",
      plotSpacePercent: "30",
      // All seven columns on screen: FusionCharts would otherwise scroll the plot once columns get narrow.
      numVisiblePlot: String(short.length + 2),
      divLineAlpha: mode === "dark" ? "8" : "10",
      labelFontSize: narrow ? "9" : "11",
      labelDisplay: narrow ? "rotate" : "auto",
      slantLabel: "1",
      chartLeftMargin: "2",
      chartRightMargin: "8",
      yAxisMinValue: String(lo),
      yAxisMaxValue: String(hi),
      adjustDiv: "0",
      numDivLines: String(Math.min(9, hi - lo - 1)),
      plotToolText: "$label<br><b>$dataValue</b>",
    },
    data: [
      { label: "Target", value: n1(total), color: muted(mode), toolText: `Target cycle<br><b>${n1(total)} min</b>` },
      ...short.map((label, k) => {
        const d = b.today[k] - b.target[k];
        return {
          label,
          value: n2(d),
          displayValue: `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}`,
          color: d > 0.05 ? toneHex("bad", mode) : d < -0.05 ? toneHex("ok", mode) : muted(mode),
          toolText: `${label}<br>${b.today[k].toFixed(1)} min today against ${b.target[k].toFixed(1)} target<br><b>${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(2)} min</b>`,
        };
      }),
      { label: "Today", isSum: "1", color: STATE_COLOR.queue[mode], toolText: "Today's average cycle" },
    ],
  };
}

/* Payload distribution ------------------------------------------------------------------------- */

const PAYLOAD_BIN = 4;
const PAYLOAD_BINS = Array.from({ length: 19 }, (_, k) => 192 + k * PAYLOAD_BIN);

export function payloadBins(s: MineSim, at: number, mine: number | null): { counts: number[]; under: number; over: number; n: number; mean: number } {
  const counts = PAYLOAD_BINS.map(() => 0);
  let under = 0;
  let over = 0;
  let sum = 0;
  const list = s.recent.filter((c) => c.t > at - 120 && c.t <= at && (mine === null || c.mine === mine));
  list.forEach((c) => {
    const k = Math.max(0, Math.min(PAYLOAD_BINS.length - 1, Math.floor((c.payload - PAYLOAD_BINS[0]) / PAYLOAD_BIN)));
    counts[k] += 1;
    if (c.payload < UNDER_LOAD) under += 1;
    if (c.payload > OVER_LOAD) over += 1;
    sum += c.payload;
  });
  return { counts, under, over, n: list.length, mean: list.length ? sum / list.length : NOMINAL_PAYLOAD };
}

export function payloadSource(bins: { counts: number[] }, mode: ChartMode, narrow: boolean) {
  const nominal = PAYLOAD_BINS.findIndex((b) => b + PAYLOAD_BIN > NOMINAL_PAYLOAD);
  return {
    chart: {
      ...quiet(mode),
      chartBottomMargin: "30",
      plotSpacePercent: "12",
      divLineAlpha: mode === "dark" ? "8" : "10",
      numDivLines: "3",
      labelDisplay: "none",
      chartLeftMargin: "2",
      chartRightMargin: "6",
      yAxisName: narrow ? "" : "Loads",
      yAxisNameFontSize: "11",
      xAxisName: "Payload, tonnes",
      xAxisNameFontSize: "11",
      vDivLineAlpha: "0",
      vLineLabelBgColor: surface(mode),
      vLineLabelBgAlpha: "100",
      showVLineLabelBorder: "0",
      plotToolText: "$label t<br><b>$dataValue</b> loads in the last 2 h",
    },
    data: PAYLOAD_BINS.flatMap((b, k) => {
      const color = b + PAYLOAD_BIN <= UNDER_LOAD ? toneHex("warn", mode) : b >= OVER_LOAD ? toneHex("bad", mode) : STATE_COLOR.loaded[mode];
      const bar = { label: `${b} to ${b + PAYLOAD_BIN}`, value: String(bins.counts[k]), color, showLabel: k % 4 === 0 ? "1" : "0" };
      return k === nominal ? [{ vline: "true", lineposition: String((NOMINAL_PAYLOAD - b) / PAYLOAD_BIN), label: "Nominal 230 t", color: ink(mode), alpha: "60", dashed: "1", thickness: "1" }, bar] : [bar];
    }),
  };
}

/* Rail network --------------------------------------------------------------------------------- */

export function railSource(s: MineSim, mine: number | null, mode: ChartMode, narrow: boolean) {
  const dim = (m: number) => (mine === null || mine === m ? "100" : "30");
  const atMine = (m: number) => s.trains.filter((x) => x.mine === m && (x.st === "wait" || x.st === "load"));
  const atPort = (p: number) => s.trains.filter((x) => MINES[x.mine].port === p && x.st === "unload");
  const nodes = RAIL_NODES.map((n) => {
    const m = MINES.findIndex((x) => x.code === n.id);
    const p = n.kind === "port" ? (n.id === "PA" ? 0 : 1) : -1;
    const sub =
      n.kind === "mine"
        ? (() => {
            const list = atMine(m);
            const loading = list.filter((x) => x.st === "load").length;
            return `${loading ? "Loading 1" : "Idle"}${list.length - loading ? `, ${list.length - loading} wait` : ""}`;
          })()
        : n.kind === "port"
          ? `Unloading ${atPort(p).length}`
          : "";
    const w = narrow ? 70 : 104;
    return {
      id: n.id,
      label: n.kind === "junction" ? n.name.replace(" Junction", " Jn") : narrow ? n.name : `${n.name}{br}${sub}`,
      x: String(n.x),
      y: String(n.y),
      shape: "rect",
      width: String(n.kind === "junction" ? Math.round(w * 0.95) : w),
      height: n.kind === "junction" ? (narrow ? "20" : "24") : narrow ? "30" : "38",
      radius: String(Math.round(w * 0.55)),
      color: mode === "dark" ? "#1f2330" : "#f2f4f8",
      alpha: m >= 0 ? dim(m) : "100",
      borderColor: n.kind === "port" ? ink(mode) : m >= 0 ? MINE_COLOR[m][mode] : muted(mode),
      borderThickness: "2",
      labelFontColor: ink(mode),
      labelFontSize: narrow ? "9" : "11",
      toolText: n.kind === "mine" ? `<b>${n.name} load-out</b>{br}${Math.round(s.pits[m].stock / 1000)} kt crushed ore waiting{br}${sub}` : n.kind === "port" ? `<b>${n.name}</b>{br}${sub}` : n.name,
    };
  });
  const trains = s.trains
    .map((tr, i) => ({ tr, i }))
    .filter(({ tr }) => tr.st === "loaded" || tr.st === "empty" || tr.held)
    .map(({ tr, i }) => {
      const loaded = tr.st === "loaded";
      const p = railPoint(tr.mine, tr.km, loaded ? 1.6 : -1.6);
      const color = tr.held ? toneHex("warn", mode) : loaded ? MINE_COLOR[tr.mine][mode] : surface(mode);
      const left = Math.round(RAIL_KM[tr.mine] - tr.km);
      return {
        id: `train-${i}`,
        label: tr.held ? tr.name : "",
        x: n2(p.x),
        y: n2(p.y),
        shape: tr.held ? "polygon" : "circle",
        numSides: "3",
        radius: tr.held ? (narrow ? "8" : "10") : narrow ? "4.5" : "6",
        color,
        alpha: tr.held ? "100" : dim(tr.mine),
        borderColor: tr.held ? surface(mode) : MINE_COLOR[tr.mine][mode],
        borderThickness: loaded ? "1" : "2",
        labelFontColor: ink(mode),
        labelFontSize: "10",
        toolText: `<b>Train ${tr.name}</b>{br}${tr.held ? `Held: ${tr.why}` : loaded ? `Loaded, ${MINES[tr.mine].grade}` : "Empty, returning"}{br}${loaded || tr.held ? `${left} km to ${MINES[tr.mine].port === 0 ? "Port Ardena" : "Cape Wren"}` : `${Math.round(tr.km)} km to ${MINES[tr.mine].name}`}`,
      };
    });
  return {
    chart: {
      ...quiet(mode),
      viewMode: "1",
      enableLink: "0",
      showFormBtn: "0",
      showRestoreBtn: "0",
      is3D: "0",
      use3DLighting: "0",
      xAxisMinValue: "0",
      xAxisMaxValue: "100",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      showYAxisValues: "0",
      showXAxisValues: "0",
      showLimits: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      numVDivLines: "0",
      showVDivLines: "0",
      showPlotBorder: "1",
      baseFontSize: narrow ? "9" : "11",
      baseFontColor: ink(mode),
      chartTopMargin: "4",
      chartBottomMargin: "4",
      chartLeftMargin: "4",
      chartRightMargin: "4",
      canvasPadding: "0",
    },
    dataset: [{ data: [...nodes, ...trains] }],
    connectors: [
      {
        stdThickness: "3",
        connector: RAIL_LINKS.map((l) => ({
          from: l.from,
          to: l.to,
          color: muted(mode),
          alpha: "55",
          strength: "1",
          arrowAtStart: "0",
          arrowAtEnd: "0",
          toolText: `${railNode(l.from).name} to ${railNode(l.to).name}, ${l.km} km`,
        })),
      },
    ],
  };
}

/* Port stockpiles ------------------------------------------------------------------------------ */

export function nominated(s: MineSim, grade: number, at: number, days = 5): { ships: number; tonnes: number } {
  const list = s.port.nominated.filter((x) => x.grade === grade && x.eta >= at - 720 && x.eta < at + days * 1440);
  return { ships: list.length, tonnes: list.reduce((a, x) => a + x.tonnes, 0) };
}

/* Ore grade ------------------------------------------------------------------------------------ */

export function gradeTarget(mine: number | null): number {
  if (mine !== null) return FE_TARGET[mine];
  const w = PLAN_RATE.map((v, m) => v * (MINES[m].shovels.filter((x) => x.ore).length / MINES[m].shovels.length));
  return FE_TARGET.reduce((a, v, m) => a + v * w[m], 0) / w.reduce((a, v) => a + v, 0);
}

export function gradeValue(p: Sample, mine: number | null): number {
  if (mine !== null) return p.fe[mine];
  const w = PLAN_RATE.map((v, m) => v * (MINES[m].shovels.filter((x) => x.ore).length / MINES[m].shovels.length));
  return p.fe.reduce((a, v, m) => a + v * w[m], 0) / w.reduce((a, v) => a + v, 0);
}

export function gradeSource(points: { t: number; v: number }[], mine: number | null, mode: ChartMode, narrow: boolean, every: number) {
  const target = gradeTarget(mine);
  const lo = target - FE_LIMIT - 0.4;
  const hi = target + FE_LIMIT + 0.4;
  return {
    chart: {
      ...quiet(mode),
      chartBottomMargin: "30",
      yAxisMinValue: n1(lo),
      yAxisMaxValue: n1(hi),
      adjustDiv: "0",
      numDivLines: "3",
      decimals: "2",
      forceYAxisValueDecimals: "1",
      yAxisValueDecimals: "1",
      numberSuffix: "%",
      labelDisplay: "none",
      drawAnchors: "1",
      anchorRadius: narrow ? "2.5" : "3",
      lineThickness: "2",
      chartLeftMargin: "2",
      chartRightMargin: "8",
      chartTopMargin: "10",
      plotToolText: "$label<br><b>$dataValue</b> Fe",
    },
    categories: [{ category: points.map((p) => ({ label: clock(p.t), showLabel: showLabel(p.t, every, stepOf(points)) })) }],
    dataset: [
      {
        seriesname: "Blend Fe",
        color: ink(mode),
        anchorBgColor: ink(mode),
        anchorBorderColor: surface(mode),
        data: points.map((p) => {
          const off = Math.abs(p.v - target);
          const c = off > FE_LIMIT ? toneHex("bad", mode) : off > FE_BAND ? toneHex("warn", mode) : null;
          return c ? { value: n2(p.v), anchorBgColor: c, anchorRadius: narrow ? "3.5" : "4.5" } : { value: n2(p.v) };
        }),
      },
    ],
    trendlines: [
      {
        line: [
          { isTrendZone: "1", startValue: n2(target - FE_BAND), endValue: n2(target + FE_BAND), color: STATE_COLOR.loaded[mode], alpha: mode === "dark" ? "16" : "14", displayValue: " ", toolText: `Target band ${n1(target - FE_BAND)} to ${n1(target + FE_BAND)}% Fe` },
          { startValue: n2(target), color: STATE_COLOR.loaded[mode], alpha: "70", thickness: "1", displayValue: narrow ? " " : "Target", valueOnRight: "1" },
          { startValue: n2(target + FE_LIMIT), color: toneHex("bad", mode), alpha: "70", dashed: "1", thickness: "1", displayValue: narrow ? " " : "Upper limit", valueOnRight: "1" },
          { startValue: n2(target - FE_LIMIT), color: toneHex("bad", mode), alpha: "70", dashed: "1", thickness: "1", displayValue: narrow ? " " : "Lower limit", valueOnRight: "1" },
        ],
      },
    ],
  };
}

/* Equipment health ----------------------------------------------------------------------------- */

const HEAT = {
  dark: { ok0: "#1d3a33", ok1: "#2f6b5c", warn: "#f5a623", bad: "#ff5d6c" },
  light: { ok0: "#e3f4ef", ok1: "#a6dccd", warn: "#f0b247", bad: "#e5384c" },
};

export function healthTrucks(s: MineSim, mine: number | null, max: number): number[] {
  const list = TRUCKS.map((x, i) => ({ x, i })).filter(({ x, i }) => (mine === null || x.mine === mine) && s.trucks[i].st !== "maint");
  if (mine !== null && list.length <= max) return list.map(({ i }) => i);
  return list
    .map(({ i }) => ({ i, score: truckHealth(s.trucks[i]).score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.i);
}

export function healthSource(s: MineSim, trucks: number[], mode: ChartMode, narrow: boolean) {
  const h = HEAT[mode];
  return {
    chart: {
      ...quiet(mode),
      showValues: "0",
      showPlotBorder: "1",
      plotBorderThickness: "2",
      plotBorderColor: surface(mode),
      plotBorderAlpha: "100",
      mapByPercent: "0",
      xAxisPosition: "top",
      labelFontSize: narrow ? "9" : "10",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      plotToolText: "<b>$columnLabel</b>, $rowLabel{br}$displayValue",
    },
    rows: { row: SENSORS.map((x) => ({ id: x.key, label: x.label })) },
    columns: { column: trucks.map((i) => ({ id: `t${i}`, label: TRUCKS[i].name.replace("-", "") })) },
    dataset: [
      {
        data: trucks.flatMap((i) =>
          SENSORS.map((x) => {
            const v = s.trucks[i][x.key];
            const score = sensorScore(x.key, v);
            const word = score >= 80 ? "Critical" : score >= 60 ? "Watch" : "Normal";
            return { rowid: x.key, columnid: `t${i}`, value: n1(score), displayValue: `${x.key === "vib" ? v.toFixed(1) : Math.round(v)} ${x.unit}, ${word}` };
          }),
        ),
      },
    ],
    colorRange: {
      gradient: "0",
      minValue: "0",
      code: h.ok0,
      color: [
        { minValue: "0", maxValue: "30", code: h.ok0, label: "Normal" },
        { minValue: "30", maxValue: "60", code: h.ok1, label: "Normal, rising" },
        { minValue: "60", maxValue: "80", code: h.warn, label: "Watch" },
        { minValue: "80", maxValue: "101", code: h.bad, label: "Critical" },
      ],
    },
  };
}

export const heatKey = (mode: ChartMode) => [
  { label: "Normal", color: HEAT[mode].ok0 },
  { label: "Rising", color: HEAT[mode].ok1 },
  { label: "Watch", color: HEAT[mode].warn },
  { label: "Critical", color: HEAT[mode].bad },
];

