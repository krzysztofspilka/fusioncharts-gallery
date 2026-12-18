import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  CHANNEL_COLORS,
  CHANNELS,
  change,
  mix,
  money,
  monthLabel,
  PRODUCT_COLORS,
  PRODUCTS,
  productTint,
  REGIONS,
  signedMoney,
  TIER_COLORS,
  TIERS,
  type Period,
  type RevNode,
  type Totals,
} from "@/components/dashboards/RevenueDrilldown.data";

const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

export const UP = { dark: "#3dd68c", light: "#16865a" } as const;
export const DOWN = { dark: "#ff6b7d", light: "#d6334a" } as const;
const SURFACE: Record<ChartMode, string> = { dark: "#14161d", light: "#ffffff" };
const SURFACE_2: Record<ChartMode, string> = { dark: "#1b1e27", light: "#f1f3f8" };
const INK: Record<ChartMode, string> = { dark: "#e8ebf2", light: "#14161d" };
const LINE: Record<ChartMode, string> = { dark: "#353b4a", light: "#cdd4e0" };
const MUTED: Record<ChartMode, string> = { dark: "#6a7186", light: "#9aa1b2" };

const MONEY = {
  numberPrefix: "$",
  formatNumberScale: "1",
  defaultNumberScale: "M",
  numberScaleValue: "1000",
  numberScaleUnit: "B",
  decimals: "1",
  forceDecimals: "0",
};

function fade(on: boolean): string {
  return on ? "100" : "28";
}

export function trendSource(mode: ChartMode, compact: boolean, period: Period, months: Totals[], start: number) {
  const inPeriod = (m: number) => m >= period.start && m < period.end;
  const cats = months.flatMap((_, i) => {
    const m = start + i;
    const label = { label: monthLabel(m) };
    if (m !== period.start) return [label];
    return [{ vline: "true", lineposition: "0", color: MUTED[mode], alpha: "60", dashed: "1", dashLen: "3", dashGap: "3", thickness: "1", label: period.label, labelHAlign: "left", labelVAlign: "top", labelPosition: "0" }, label];
  });
  return {
    chart: {
      ...chartSkin(mode),
      ...MONEY,
      chartTopMargin: "18",
      chartLeftMargin: "2",
      chartBottomMargin: "20",
      showLegend: "0",
      numDivLines: "3",
      setAdaptiveYMin: "1",
      labelStep: compact ? "6" : "3",
      showValues: "0",
      drawAnchors: "1",
      anchorRadius: "2.5",
      anchorBorderThickness: "1",
      lineThickness: "2",
      valueFontSize: "10",
      valueFontBold: "1",
      valuePosition: "above",
      drawCrossLine: "1",
      plotToolText: "<b>$label</b>{br}$seriesName $dataValue",
    },
    categories: [{ category: cats }],
    dataset: [
      {
        seriesname: "Revenue",
        color: "#6d4bff",
        anchorBgColor: "#6d4bff",
        lineThickness: "2.5",
        showValues: compact ? "0" : "1",
        data: months.map((t, i) => {
          const v = change(t.rev, t.bud);
          const show = inPeriod(start + i);
          return {
            value: t.rev.toFixed(2),
            displayValue: show ? `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(0)}%` : " ",
            valueFontColor: v >= 0 ? UP[mode] : DOWN[mode],
            alpha: show ? "100" : "45",
          };
        }),
      },
      { seriesname: "Budget", color: MUTED[mode], dashed: "1", lineDashLen: "4", lineDashGap: "3", drawAnchors: "0", data: months.map((t) => ({ value: t.bud.toFixed(2) })) },
      { seriesname: "Forecast", color: "#28d9c5", dashed: "1", lineDashLen: "2", lineDashGap: "3", drawAnchors: "0", data: months.map((t) => ({ value: t.fc.toFixed(2) })) },
    ],
  };
}

export function varianceSource(mode: ChartMode, compact: boolean, period: Period, months: Totals[], start: number) {
  const inPeriod = (m: number) => m >= period.start && m < period.end;
  const values = months.map((t) => t.rev - t.bud);
  const ranked = values
    .map((v, i) => ({ v: Math.abs(v), i }))
    .filter(({ i }) => inPeriod(start + i))
    .sort((a, b) => b.v - a.v);
  const shown = new Set<number>();
  ranked.forEach(({ i }) => {
    if (shown.size < 4 && ![...shown].some((j) => Math.abs(j - i) < 2)) shown.add(i);
  });
  const label = (v: number, i: number, positive: boolean) => (!compact && shown.has(i) && v >= 0 === positive ? signedMoney(v) : " ");
  return {
    chart: {
      ...chartSkin(mode),
      ...MONEY,
      chartTopMargin: "16",
      chartLeftMargin: "2",
      chartBottomMargin: "20",
      showLegend: "0",
      numDivLines: "2",
      drawAnchors: "0",
      labelStep: compact ? "6" : "3",
      showValues: "1",
      valueFontSize: "10",
      plotFillAlpha: "55",
      showPlotBorder: "1",
      plotBorderThickness: "1.5",
      plotBorderAlpha: "100",
      showZeroPlane: "1",
      zeroPlaneColor: INK[mode],
      zeroPlaneAlpha: "30",
      zeroPlaneThickness: "1",
      drawCrossLine: "1",
      plotToolText: "<b>$label</b>{br}$seriesName $dataValue",
    },
    categories: [{ category: months.map((_, i) => ({ label: monthLabel(start + i) })) }],
    dataset: [
      {
        seriesname: "Ahead of budget",
        color: UP[mode],
        plotBorderColor: UP[mode],
        valueFontColor: UP[mode],
        data: values.map((v, i) => ({ value: Math.max(0, v).toFixed(2), displayValue: label(v, i, true) })),
      },
      {
        seriesname: "Behind budget",
        color: DOWN[mode],
        plotBorderColor: DOWN[mode],
        valueFontColor: DOWN[mode],
        data: values.map((v, i) => ({ value: Math.min(0, v).toFixed(2), displayValue: label(v, i, false) })),
      },
    ],
  };
}

function comparison(mode: ChartMode, labels: string[], colors: string[], rows: Totals[], selected: number | null) {
  return {
    chart: {
      ...chartSkin(mode),
      ...MONEY,
      chartTopMargin: "4",
      chartRightMargin: "52",
      chartBottomMargin: "22",
      showLegend: "0",
      numDivLines: "0",
      showYAxisValues: "0",
      plotSpacePercent: "30",
      showValues: "0",
      valueFontColor: INK[mode],
      valueFontSize: "10",
      placeValuesInside: "0",
      drawCrossLine: "0",
      labelDisplay: "auto",
      maxLabelWidthPercent: "40",
      plotToolText: "<b>$label</b>{br}$seriesName $dataValue",
    },
    categories: [{ category: labels.map((label) => ({ label })) }],
    dataset: [
      {
        seriesname: "Revenue",
        showValues: "1",
        data: rows.map((t, i) => ({
          value: t.rev.toFixed(2),
          color: colors[i],
          alpha: fade(selected === null || selected === i),
          toolText: `<b>${labels[i]}</b>{br}Revenue ${money(t.rev)}{br}Budget ${money(t.bud)}{br}${change(t.rev, t.bud) >= 0 ? "Ahead" : "Behind"} by ${Math.abs(change(t.rev, t.bud)).toFixed(1)}%{br}Click to filter`,
        })),
      },
      {
        seriesname: "Budget",
        color: MUTED[mode],
        data: rows.map((t, i) => ({ value: t.bud.toFixed(2), alpha: selected === null || selected === i ? "55" : "18", toolText: `<b>${labels[i]}</b>{br}Budget ${money(t.bud)}` })),
      },
    ],
  };
}

export function regionSource(mode: ChartMode, rows: Totals[], selected: number | null) {
  return comparison(
    mode,
    REGIONS.map((r) => r.short),
    REGIONS.map((r) => r.color),
    rows,
    selected,
  );
}

export function productSource(mode: ChartMode, rows: Totals[], selected: number | null) {
  return comparison(mode, PRODUCTS, PRODUCT_COLORS, rows, selected);
}

function ring(mode: ChartMode, labels: string[], colors: string[], rows: Totals[], selected: number | null, centre: string) {
  const total = rows.reduce((a, t) => a + t.rev, 0);
  return {
    chart: {
      ...chartSkin(mode),
      ...MONEY,
      chartTopMargin: "4",
      chartBottomMargin: "4",
      showLegend: "0",
      showLabels: "0",
      showValues: "0",
      showPercentInTooltip: "0",
      showPlotBorder: "1",
      plotBorderColor: SURFACE[mode],
      plotBorderThickness: "2",
      plotBorderAlpha: "100",
      enableSlicing: "0",
      slicingDistance: "8",
      startingAngle: "90",
      doughnutRadius: "62%",
      defaultCenterLabel: `${centre}<br>${money(total)}`,
      centerLabel: "$label<br>$percentValue",
      centerLabelBold: "1",
      centerLabelFontSize: "12",
      centerLabelColor: INK[mode],
      plotToolText: "<b>$label</b>{br}$dataValue, $percentValue{br}Click to filter",
    },
    data: rows.map((t, i) => ({
      label: labels[i],
      value: t.rev.toFixed(2),
      color: colors[i],
      alpha: fade(selected === null || selected === i),
      isSliced: selected === i ? "1" : "0",
    })),
  };
}

export function channelSource(mode: ChartMode, rows: Totals[], selected: number | null) {
  return ring(mode, CHANNELS, CHANNEL_COLORS, rows, selected, "Channels");
}

export function tierSource(mode: ChartMode, rows: Totals[], selected: number | null) {
  return ring(mode, TIERS, TIER_COLORS, rows, selected, "Tiers");
}

function backButton(mode: ChartMode) {
  return {
    message: "‹  Back",
    font: FONT,
    fontSize: "12",
    fontColor: INK[mode],
    bgColor: SURFACE_2[mode],
    borderColor: LINE[mode],
    padding: "6",
    bold: "0",
  };
}

export function linkLevels(mode: ChartMode) {
  return [
    { type: "column2d", overlayButton: backButton(mode) },
    { type: "pie2d", overlayButton: backButton(mode) },
  ];
}

function labelled(compact: boolean) {
  return compact
    ? { showLegend: "1", showLabels: "0", showValues: "0", showValuesInLegend: "0", legendItemFontSize: "12", chartBottomMargin: "28" }
    : { showLegend: "0", showLabels: "1", showValues: "1" };
}

function pieSource(country: RevNode, mode: ChartMode, compact: boolean) {
  return {
    scope: country.id,
    chart: {
      ...chartSkin(mode),
      ...MONEY,
      chartTopMargin: "40",
      ...labelled(compact),
      showPercentValues: "0",
      labelSepChar: "  ",
      enableSmartLabels: "1",
      smartLineColor: LINE[mode],
      smartLineThickness: "1",
      smartLabelClearance: "4",
      labelFontColor: INK[mode],
      showPlotBorder: "1",
      plotBorderColor: SURFACE[mode],
      plotBorderThickness: "2",
      plotBorderAlpha: "100",
      enableSlicing: "1",
      slicingDistance: "14",
      startingAngle: "90",
      plotToolText: `<b>$label</b>{br}$dataValue, $percentValue of ${country.name}`,
    },
    data: country.children.map((p, i) => ({ label: p.name, value: p.value.toFixed(2), color: productTint(country.color, i, mode) })),
  };
}

export function columnSource(region: RevNode, mode: ChartMode, compact: boolean, focus: string | null = null) {
  return {
    scope: region.id,
    chart: {
      ...chartSkin(mode),
      ...MONEY,
      chartTopMargin: "44",
      chartLeftMargin: "4",
      chartBottomMargin: "34",
      decimals: "2",
      drawCrossLine: "0",
      showValues: compact ? "0" : "1",
      placeValuesInside: "0",
      valueFontColor: INK[mode],
      plotSpacePercent: "38",
      labelDisplay: "auto",
      maxLabelHeight: "48",
      showLegend: "0",
      yAxisValuesPadding: "8",
      numDivLines: "4",
      plotToolText: "<b>$label</b>{br}$dataValue{br}Click to open product lines",
    },
    data: region.children.map((c) => ({
      label: c.name,
      value: c.value.toFixed(2),
      color: region.color,
      alpha: !focus || focus === c.id ? "92" : "28",
      link: `newchart-json-${c.id}`,
    })),
    linkeddata: region.children.map((c) => ({ id: c.id, linkedchart: pieSource(c, mode, compact) })),
  };
}

export function linkedSource(mode: ChartMode, compact: boolean, root: RevNode) {
  return {
    scope: root.id,
    chart: {
      ...chartSkin(mode),
      ...MONEY,
      chartTopMargin: "16",
      ...labelled(compact),
      showPercentValues: "0",
      labelSepChar: "  ",
      enableSmartLabels: "1",
      smartLineColor: LINE[mode],
      smartLineThickness: "1",
      labelFontColor: INK[mode],
      showPlotBorder: "1",
      plotBorderColor: SURFACE[mode],
      plotBorderThickness: "3",
      plotBorderAlpha: "100",
      enableSlicing: "1",
      slicingDistance: "12",
      startingAngle: "90",
      defaultCenterLabel: `Revenue<br>${money(root.value)}`,
      centerLabel: "$label<br>$dataValue",
      centerLabelBold: "1",
      centerLabelFontSize: "14",
      centerLabelColor: INK[mode],
      plotToolText: "<b>$label</b>{br}$dataValue, $percentValue{br}Click to open countries",
    },
    data: root.children.map((r) => ({ label: r.name, value: r.value.toFixed(2), color: r.color, link: `newchart-json-${r.id}` })),
    linkeddata: root.children.map((r) => ({ id: r.id, linkedchart: columnSource(r, mode, compact) })),
  };
}

export interface Focus {
  region: string | null;
  country: string | null;
  product: number | null;
}

function visible(id: string, focus: Focus, leaf: number | null): boolean {
  if (focus.country && !(id.startsWith(`${focus.country}-`) || id === focus.country || focus.country.startsWith(`${id}-`))) return false;
  if (!focus.country && focus.region && !(id === focus.region || id.startsWith(`${focus.region}-`))) return false;
  if (leaf !== null && focus.product !== null && leaf !== focus.product) return false;
  return true;
}

export function sunburstSource(mode: ChartMode, root: RevNode, focus: Focus) {
  const rows: Record<string, string>[] = [{ id: root.id, parent: "", name: "All", value: root.value.toFixed(2), color: SURFACE_2[mode] }];
  root.children.forEach((r) => {
    rows.push({ id: r.id, parent: root.id, name: r.name, value: r.value.toFixed(2), color: r.color, alpha: fade(visible(r.id, focus, null)) });
    r.children.forEach((c) => {
      rows.push({ id: c.id, parent: r.id, name: c.name, value: c.value.toFixed(2), color: mix(r.color, SURFACE[mode], 0.18), alpha: fade(visible(c.id, focus, null)) });
      c.children.forEach((p, i) => {
        rows.push({ id: p.id, parent: c.id, name: p.name, value: p.value.toFixed(2), color: productTint(r.color, i, mode), alpha: fade(visible(p.id, focus, i)) });
      });
    });
  });
  return {
    chart: {
      ...chartSkin(mode),
      ...MONEY,
      allowDrillToNode: "0",
      showLegend: "0",
      showPlotBorder: "1",
      plotBorderColor: SURFACE[mode],
      plotBorderThickness: "1",
      plotBorderAlpha: "100",
      showLabels: "1",
      valueFontColor: mode === "dark" ? "#ffffff" : "#14161d",
      valueFontSize: "10",
      showValues: "0",
      unfocussedAlpha: "25",
      plotToolText: "<b>$label</b>{br}$dataValue{br}Click to filter",
    },
    data: rows,
  };
}
