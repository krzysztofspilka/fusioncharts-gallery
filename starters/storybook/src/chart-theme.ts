/** The design tokens a chart takes its look from, by the names shadcn/ui gives them. */
const TOKENS = {
  text: "--foreground",
  label: "--muted-foreground",
  card: "--card",
  line: "--border",
  tip: "--popover",
  tipText: "--popover-foreground",
};
const SERIES = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `--chart-${n}`);

let paint: CanvasRenderingContext2D | null | undefined;

/** FusionCharts takes hex colors. The browser can paint any CSS color, so it converts oklch, and see-through colors over what is behind them. */
export function toHex(color: string, behind = "#fff"): string {
  paint ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!paint) return "#808080";
  for (const layer of [behind, color]) {
    paint.fillStyle = layer;
    paint.fillRect(0, 0, 1, 1);
  }
  return `#${[...paint.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

/** A color part of the way from one hex color to another, for steps on a scale. */
export function mix(from: string, to: string, amount: number): string {
  const part = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
  return `#${[1, 3, 5].map((at) => Math.round(part(from, at) + (part(to, at) - part(from, at)) * amount).toString(16).padStart(2, "0")).join("")}`;
}

export type ChartTheme = ReturnType<typeof chartTheme>;

/** The tokens in force at an element, turned into chart settings. */
export function chartTheme(element: Element) {
  const css = getComputedStyle(element);
  const read = (name: string) => css.getPropertyValue(name).trim();
  const hex = (name: string) => toHex(read(name), read(TOKENS.card));
  const font = css.fontFamily.replaceAll('"', "");
  return {
    theme: "fusion",
    baseFont: font,
    valueFont: font,
    legendItemFont: font,
    baseFontColor: hex(TOKENS.label),
    labelFontColor: hex(TOKENS.label),
    valueFontColor: hex(TOKENS.text),
    legendItemFontColor: hex(TOKENS.text),
    centerLabelColor: hex(TOKENS.text),
    bgColor: hex(TOKENS.card),
    canvasBgColor: hex(TOKENS.card),
    divLineColor: hex(TOKENS.line),
    crossLineColor: hex(TOKENS.line),
    toolTipBgColor: hex(TOKENS.tip),
    toolTipColor: hex(TOKENS.tipText),
    toolTipBorderColor: hex(TOKENS.line),
    paletteColors: SERIES.filter(read).map(hex).join(","),
    usePlotGradientColor: "0",
    showBorder: "0",
  };
}

/** Time series charts take CSS-like styles, so they get the same tokens in that form. */
export function timeSeriesLook(theme: ChartTheme) {
  const line = { stroke: theme.divLineColor };
  const text = { fill: theme.labelFontColor };
  const axis = { label: text, "label-major": text, "label-minor": text, "label-context": text, "grid-line": line, "tick-mark": line, "tick-mark-major": line, "tick-mark-minor": line };
  return {
    axis,
    chart: { style: { background: { fill: theme.bgColor }, canvas: { fill: theme.bgColor, stroke: theme.divLineColor }, text: { "font-family": theme.baseFont } } },
    tooltip: {
      style: {
        container: { "background-color": theme.toolTipBgColor, border: `1px solid ${theme.toolTipBorderColor}` },
        header: { color: theme.toolTipColor },
        text: { color: theme.toolTipColor },
      },
    },
    crossline: { style: { line } },
    navigator: {
      scrollbar: { style: { button: { fill: theme.divLineColor }, arrow: text, track: { fill: theme.bgColor }, scroller: { fill: theme.divLineColor }, grip: text } },
      window: { style: { handle: { fill: theme.divLineColor }, "handle-grip": text } },
    },
  };
}

/** Calls back when a class or style changes on an element or around it, which is how a page switches its theme. */
export function watchTheme(element: Element, changed: () => void): () => void {
  const observer = new MutationObserver(changed);
  for (let node: Element | null = element; node; node = node.parentElement) observer.observe(node, { attributeFilter: ["class", "style", "data-theme"] });
  return () => observer.disconnect();
}
