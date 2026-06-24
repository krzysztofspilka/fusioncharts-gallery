/**
 * FusionCharts attribute "skins" that map our design tokens onto the chart
 * surface. Charts render on a transparent canvas so the card behind them shows
 * through, and every font / grid / tooltip colour is driven from here. Switching
 * skin is a `dataSource` prop change — react-fusioncharts re-applies it in place
 * (no remount, no flash).
 */

export type ChartMode = "dark" | "light";
export type Skin = Record<string, string>;

/** 8-step categorical palette, contrast-checked on both surfaces. */
export const DATA_PALETTE = [
  "#6d4bff",
  "#28d9c5",
  "#5b8def",
  "#f5a623",
  "#ff6b9d",
  "#9b6dff",
  "#3dd68c",
  "#ff7a59",
];

const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

const base: Skin = {
  theme: "fusion",
  baseFont: FONT,
  baseFontSize: "12",
  bgColor: "#000000",
  bgAlpha: "0",
  canvasBgColor: "#000000",
  canvasBgAlpha: "0",
  showBorder: "0",
  showCanvasBorder: "0",
  canvasPadding: "0",
  chartTopMargin: "6",
  chartBottomMargin: "6",
  chartLeftMargin: "0",
  chartRightMargin: "6",
  paletteColors: DATA_PALETTE.join(","),
  usePlotGradientColor: "0",
  showPlotBorder: "0",
  plotFillAlpha: "92",
  showValues: "0",
  showLegend: "1",
  legendPosition: "bottom",
  legendItemFontSize: "12",
  legendIconScale: "0.9",
  legendBgAlpha: "0",
  legendBorderAlpha: "0",
  legendShadow: "0",
  drawCrossLine: "1",
  showHoverEffect: "1",
  animation: "1",
  animationDuration: "0.4",
  divLineThickness: "1",
  divLineDashed: "0",
  showAlternateHGridColor: "0",
  showAlternateVGridColor: "0",
  labelFontSize: "11",
  valueFontSize: "11",
  captionFontSize: "0",
  caption: "",
  subCaption: "",
  exportEnabled: "0",
  toolTipBorderRadius: "6",
  toolTipPadding: "8",
};

const dark: Skin = {
  ...base,
  // Opaque, surface-matching background so a dark chart can never render light
  // (the FusionCharts "fusion" theme is light-biased; this guarantees the look).
  bgColor: "#14161d",
  bgAlpha: "100",
  canvasBgColor: "#14161d",
  canvasBgAlpha: "100",
  divLineColor: "#ffffff",
  divLineAlpha: "8",
  vDivLineColor: "#ffffff",
  vDivLineAlpha: "5",
  labelFontColor: "#9098aa",
  valueFontColor: "#c2c8d6",
  baseFontColor: "#9098aa",
  outCnvBaseFontColor: "#6a7186",
  xAxisNameFontColor: "#6a7186",
  yAxisNameFontColor: "#6a7186",
  legendItemFontColor: "#c2c8d6",
  legendItemHoverFontColor: "#ffffff",
  captionFontColor: "#e8ebf2",
  subCaptionFontColor: "#9098aa",
  crossLineColor: "#6d4bff",
  crossLineAlpha: "45",
  toolTipBgColor: "#1b1e27",
  toolTipColor: "#e8ebf2",
  toolTipBorderColor: "#353b4a",
  toolTipBorderAlpha: "100",
  anchorBorderColor: "#14161d",
  anchorBgColor: "#e8ebf2",
};

const light: Skin = {
  ...base,
  bgColor: "#ffffff",
  bgAlpha: "100",
  canvasBgColor: "#ffffff",
  canvasBgAlpha: "100",
  divLineColor: "#0b0c10",
  divLineAlpha: "8",
  vDivLineColor: "#0b0c10",
  vDivLineAlpha: "5",
  labelFontColor: "#5a6175",
  valueFontColor: "#14161d",
  baseFontColor: "#5a6175",
  outCnvBaseFontColor: "#8990a2",
  xAxisNameFontColor: "#8990a2",
  yAxisNameFontColor: "#8990a2",
  legendItemFontColor: "#5a6175",
  legendItemHoverFontColor: "#14161d",
  captionFontColor: "#14161d",
  subCaptionFontColor: "#5a6175",
  crossLineColor: "#6d4bff",
  crossLineAlpha: "30",
  toolTipBgColor: "#14161d",
  toolTipColor: "#ffffff",
  toolTipBorderColor: "#14161d",
  toolTipBorderAlpha: "100",
  anchorBorderColor: "#ffffff",
  anchorBgColor: "#14161d",
};

const SKINS: Record<ChartMode, Skin> = { dark, light };

/** A fresh copy of the skin attributes for the given colour mode. */
export function chartSkin(mode: ChartMode): Skin {
  return { ...SKINS[mode] };
}
