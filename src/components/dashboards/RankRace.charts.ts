import { chartSkin, type ChartMode } from "@/lib/skins";
import { EVENTS, monthLabel, SHARE_HISTORY, SPAN, TOP, type Entry, type Snapshot } from "@/components/dashboards/RankRace.data";

export type Metric = "raised" | "share";

/** Millions of dollars as "$8.7M", "$463M" or "$1.14B". */
export const money = (m: number) => (m >= 1000 ? `$${(m / 1000).toFixed(2)}B` : m >= 100 ? `$${m.toFixed(0)}M` : `$${m.toFixed(1)}M`);
export const percent = (n: number, digits = 1) => `${n.toFixed(digits)}%`;

const ink = (mode: ChartMode) => (mode === "dark" ? "#e8ebf2" : "#14161d");
const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");
const live = (e: Entry) => e.value >= 0.05;

/** A campaign colour deep enough to read as text on a white chart. */
function textTone(hex: string, mode: ChartMode): string {
  if (mode === "dark") return hex;
  return `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.55).toString(16).padStart(2, "0")).join("")}`;
}
const tag = (e: Entry) => `${e.name} (${e.party})`;

export function raceSource(snap: Snapshot, mode: ChartMode, metric: Metric, compact: boolean) {
  const rows = snap.entries.filter(live).slice(0, TOP);
  const leader = rows[0];
  const value = (e: Entry) => (metric === "raised" ? e.value : e.share);
  const color = ink(mode);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showValues: "1",
      showLegend: "0",
      showYAxisValues: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: String(value(leader) * 1.18),
      adjustDiv: "0",
      plotSpacePercent: "24",
      showToolTip: "0",
      showHoverEffect: "0",
      drawCrossLine: "0",
      labelFontSize: "13",
      labelFontColor: color,
      valueFontSize: "12",
      valueFontBold: "1",
      valueFontColor: color,
      chartLeftMargin: "4",
      chartRightMargin: "16",
      chartTopMargin: "8",
      chartBottomMargin: "26",
    },
    data: Array.from({ length: TOP }, (_, i) => {
      const e = rows[i];
      if (!e) return { label: " ", value: "0", displayValue: " ", alpha: "0" };
      return {
        label: tag(e),
        value: value(e).toFixed(3),
        color: e.color,
        alpha: i === 0 ? "100" : "78",
        displayValue: metric === "raised" ? money(e.value) : percent(e.share),
      };
    }),
    annotations: {
      autoScale: "0",
      groups: [
        {
          id: "counter",
          items: [
            { id: "month", type: "text", text: snap.label, x: "$canvasEndX - 8", y: compact ? "$canvasEndY - 46" : "$canvasEndY - 62", fontSize: compact ? "36" : "64", bold: "1", align: "right", color, alpha: mode === "dark" ? "26" : "18" },
            { id: "leader", type: "text", text: `Leader  ${leader.name}  ${percent(leader.share)}`, x: "$canvasEndX - 12", y: "$canvasEndY - 14", fontSize: compact ? "12" : "14", bold: "1", align: "right", color: textTone(leader.color, mode) },
          ],
        },
      ],
    },
  };
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function tileLabel(e: Entry, compact: boolean): string {
  if (compact) return e.share >= 9 ? `${e.name}{br}${percent(e.share)}` : e.share >= 5 ? e.name : "";
  if (e.share >= 9) return `${e.name}{br}${percent(e.share)}{br}${money(e.value)}`;
  if (e.share >= 4.5) return `${e.name}{br}${percent(e.share)}`;
  return "";
}

export function treeSource(snap: Snapshot, mode: ChartMode, compact: boolean) {
  const tiles = snap.entries.filter(live);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      algorithm: "squarified",
      showParent: "0",
      showNavigationBar: "0",
      showChildLabels: "1",
      labelGlow: "0",
      labelFontSize: "12",
      labelFontBold: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "2",
      horizontalPadding: "0",
      verticalPadding: "0",
      showHoverEffect: "0",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
    },
    data: [
      {
        label: `Campaign receipts ${snap.label}`,
        value: snap.total.toFixed(2),
        fillcolor: surface(mode),
        data: tiles.map((e) => ({
          label: tileLabel(e, compact),
          tooltext: `<b>${tag(e)}</b>{br}${percent(e.share)} of receipts{br}${money(e.value)} so far${e.month === null ? "" : `{br}${money(Math.max(0, e.month))} in the past month`}`,
          value: e.value.toFixed(3),
          fillcolor: e.color,
          fontcolor: luminance(e.color) > 0.3 ? "#0b0c10" : "#ffffff",
        })),
      },
    ],
  };
}

export function historySource(snap: Snapshot, mode: ChartMode) {
  const upTo = Math.floor(snap.t + 1e-6);
  const leader = snap.entries[0].id;
  const category: Record<string, string>[] = [];
  for (let k = 0; k <= SPAN; k += 1) {
    category.push({ label: monthLabel(k) });
    // An event between two month ends draws its line between their categories.
    EVENTS.forEach((event, i) => {
      if (event.t <= k || event.t > k + 1) return;
      category.push({
        vline: "true",
        linePosition: (event.t - k).toFixed(2),
        label: event.short,
        labelPosition: i % 2 ? "0.1" : "0",
        // The last line sits near the right edge, so its label reads leftwards.
        labelHAlign: i === EVENTS.length - 1 ? "right" : "left",
        labelVAlign: "top",
        showLabelBackground: "0",
        color: ink(mode),
        alpha: event.t <= snap.t ? "45" : "15",
        dashed: "1",
        dashLen: "3",
        dashGap: "3",
      });
    });
  }
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "2",
      numberSuffix: "%",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      numDivLines: "3",
      labelStep: "4",
      chartTopMargin: "24",
      chartRightMargin: "12",
      chartBottomMargin: "30",
      vLineLabelColor: ink(mode),
      showVLineLabelBorder: "0",
      vLineLabelBgAlpha: "0",
      plotToolText: "$seriesName  $label  $dataValue",
      decimals: "1",
    },
    categories: [{ category }],
    dataset: SHARE_HISTORY.map((s) => ({
      seriesname: s.name,
      color: s.color,
      lineThickness: s.id === leader ? "3" : "1.5",
      alpha: s.id === leader ? "100" : "70",
      data: s.share.map((v, k) => (k <= upTo && v > 0.05 ? { value: v.toFixed(2) } : { value: "" })),
    })),
  };
}
