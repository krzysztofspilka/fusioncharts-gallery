import { chartSkin, type ChartMode } from "@/lib/skins";
import { EVENTS, FIRST_YEAR, SHARE_HISTORY, SPAN, TOP, type Entry, type Snapshot } from "@/components/dashboards/RankRace.data";

export type Metric = "units" | "share";

export const units = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(2)}B` : `${m.toFixed(m < 10 ? 1 : 0)}M`);
export const percent = (n: number, digits = 1) => `${n.toFixed(digits)}%`;
export const growth = (g: number | null) => (g === null ? "New" : `${g >= 0 ? "+" : "−"}${Math.abs(g).toFixed(1)}%`);

const ink = (mode: ChartMode) => (mode === "dark" ? "#e8ebf2" : "#14161d");
const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");
const live = (e: Entry) => e.units > 0.5;

export function raceSource(snap: Snapshot, mode: ChartMode, metric: Metric, compact: boolean) {
  const rows = snap.brands.filter(live).slice(0, TOP);
  const leader = rows[0];
  const value = (e: Entry) => (metric === "units" ? e.units : e.share);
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
        label: e.name,
        value: value(e).toFixed(2),
        color: e.color,
        alpha: i === 0 ? "100" : "78",
        displayValue: metric === "units" ? units(e.units) : percent(e.share),
      };
    }),
    annotations: {
      autoScale: "0",
      groups: [
        {
          id: "counter",
          items: [
            { id: "year", type: "text", text: String(snap.year), x: "$canvasEndX - 8", y: compact ? "$canvasEndY - 46" : "$canvasEndY - 66", fontSize: compact ? "48" : "88", bold: "1", align: "right", color, alpha: mode === "dark" ? "26" : "18" },
            { id: "leader", type: "text", text: `Leader  ${leader.name}  ${percent(leader.share)}`, x: "$canvasEndX - 12", y: "$canvasEndY - 14", fontSize: compact ? "12" : "14", bold: "1", align: "right", color: leader.color },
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
  if (e.share >= 9) return `${e.name}{br}${percent(e.share)}{br}${units(e.units)}  ${growth(e.growth)}`;
  if (e.share >= 4.5) return `${e.name}{br}${percent(e.share)}`;
  return "";
}

export function treeSource(snap: Snapshot, mode: ChartMode, compact: boolean) {
  const tiles = [...snap.brands.filter(live), snap.other];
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
        label: `Smartphones ${snap.year}`,
        value: snap.total.toFixed(1),
        fillcolor: surface(mode),
        data: tiles.map((e) => ({
          label: tileLabel(e, compact),
          tooltext: `<b>${e.name}</b>{br}${percent(e.share)} share{br}${units(e.units)} units{br}${growth(e.growth)} year on year`,
          value: e.units.toFixed(2),
          fillcolor: e.color,
          fontcolor: luminance(e.color) > 0.3 ? "#0b0c10" : "#ffffff",
        })),
      },
    ],
  };
}

export function historySource(snap: Snapshot, mode: ChartMode) {
  const upTo = snap.year - FIRST_YEAR;
  const leader = snap.brands[0].name;
  const years = Array.from({ length: SPAN + 1 }, (_, i) => FIRST_YEAR + i);
  const category: Record<string, string>[] = [];
  years.forEach((y) => {
    const event = EVENTS.find((e) => e.year === y);
    if (event) {
      category.push({
        vline: "true",
        linePosition: "1",
        label: event.label,
        labelPosition: EVENTS.indexOf(event) % 2 ? "0.12" : "0",
        labelHAlign: "left",
        labelVAlign: "top",
        showLabelBackground: "0",
        color: ink(mode),
        alpha: y - FIRST_YEAR <= upTo ? "45" : "15",
        dashed: "1",
        dashLen: "3",
        dashGap: "3",
      });
    }
    category.push({ label: String(y) });
  });
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "2",
      numberSuffix: "%",
      yAxisMinValue: "0",
      yAxisMaxValue: "60",
      numDivLines: "2",
      labelStep: "3",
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
      lineThickness: s.name === leader ? "3" : "1.5",
      alpha: s.name === leader ? "100" : "70",
      data: s.share.map((v, i) => (i <= upTo && v > 0.05 ? { value: v.toFixed(2) } : { value: "" })),
    })),
  };
}
