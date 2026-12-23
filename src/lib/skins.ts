export type ChartMode = "dark" | "light";
export type Skin = Record<string, string>;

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
  // Treemap and Sankey labels: FusionCharts draws a dark glow and bold text by default, which blurs small labels.
  // Sankeys also need `textOutline: "0"` in their own options.
  labelGlow: "0",
  nodeLabelFontBold: "0",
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
  nodeLabelFontColor: "#e8ebf2",
  // Gantt rows and headers highlight with the grid colour by default, which reads as flat grey.
  hoverBandColor: "#8a6cff",
  hoverBandAlpha: "16",
  processHoverBandColor: "#8a6cff",
  processHoverBandAlpha: "16",
  categoryHoverBandColor: "#8a6cff",
  categoryHoverBandAlpha: "16",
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
  nodeLabelFontColor: "#14161d",
  hoverBandColor: "#6d4bff",
  hoverBandAlpha: "9",
  processHoverBandColor: "#6d4bff",
  processHoverBandAlpha: "9",
  categoryHoverBandColor: "#6d4bff",
  categoryHoverBandAlpha: "9",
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

export function chartSkin(mode: ChartMode): Skin {
  return { ...SKINS[mode] };
}

/*
 * The chart gallery uses the nova themes of FusionCharts 4.3 ("Modern Light" and "Modern Dark"). The theme draws
 * the look: palette, type, grid, tooltips, crosslines and hover states. The gallery skin only fits the chart into
 * the site's card. Dashboards and map demos keep the site skin above, which their own designs build on.
 */

export const NOVA_THEME: Record<ChartMode, string> = { light: "nova-light", dark: "nova-dark" };

/** Colour tokens of the nova themes, as FusionCharts 4.3.0 defines them, for builders that set a colour themselves. */
export interface NovaTokens {
  /** Series colours in theme order. */
  palette: readonly string[];
  /** Status colours: gains, losses, warnings and neutral values. */
  tone: { gain: string; loss: string; warn: string; neutral: string };
  /** Text colours: values and titles, labels, and axis names. */
  ink: { text: string; label: string; subtext: string };
  /** The band behind a hovered category or row. */
  hoverBand: string;
}

const NOVA_TOKENS: Record<ChartMode, NovaTokens> = {
  light: {
    palette: ["#1A9D70", "#8A6EFF", "#E95F10", "#348CEF", "#0E98B0", "#F0507A", "#D6469E", "#AD851A", "#9B6BE0", "#588CD5", "#389B7B", "#7C8896"],
    tone: { gain: "#1B9F4C", loss: "#EF4444", warn: "#AD851A", neutral: "#6B7280" },
    ink: { text: "#1F2333", label: "#3A3F55", subtext: "#666B80" },
    hoverBand: "#F1F0FC",
  },
  dark: {
    palette: ["#1FBD87", "#8A6EFF", "#F0722A", "#3E92F0", "#12C0DE", "#F0507A", "#D6469E", "#C99A1E", "#9B6BE0", "#5C8FD6", "#3FAE8A", "#7C8896"],
    tone: { gain: "#22C55E", loss: "#EF4444", warn: "#C99A1E", neutral: "#6B7280" },
    ink: { text: "#F4F5F9", label: "#B7BBD6", subtext: "#8A90A8" },
    hoverBand: "#161A2E",
  },
};

export function novaTokens(mode: ChartMode): NovaTokens {
  return NOVA_TOKENS[mode];
}

/** Card background behind gallery charts, the same as the site's surface colour. */
const CARD: Record<ChartMode, string> = { light: "#ffffff", dark: "#14161d" };

export function gallerySkin(mode: ChartMode): Skin {
  const band = NOVA_TOKENS[mode].hoverBand;
  return {
    theme: NOVA_THEME[mode],
    // The card around the chart gives it a background, spacing and a title, so the chart draws none of its own.
    bgColor: CARD[mode],
    bgAlpha: "100",
    canvasBgColor: CARD[mode],
    canvasBgAlpha: "100",
    showBorder: "0",
    showCanvasBorder: "0",
    chartTopMargin: "6",
    chartBottomMargin: "6",
    chartLeftMargin: "0",
    chartRightMargin: "6",
    caption: "",
    captionFontSize: "0",
    subCaption: "",
    // Demo defaults: values off unless a demo turns them on, the legend below the plot.
    showValues: "0",
    showLegend: "1",
    legendPosition: "bottom",
    exportEnabled: "0",
    // Small treemap and Sankey labels blur with the default glow and bold text.
    labelGlow: "0",
    nodeLabelFontBold: "0",
    // Gantt rows and headers highlight with a flat grey by default; use the theme's hover band instead.
    hoverBandColor: band,
    hoverBandAlpha: "100",
    processHoverBandColor: band,
    processHoverBandAlpha: "100",
    categoryHoverBandColor: band,
    categoryHoverBandAlpha: "100",
  };
}
