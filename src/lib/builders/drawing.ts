import { chart, type Attrs, type BuildContext } from "@/lib/builders/shared";
import { CAPTION_ROOM } from "@/lib/builders/shapes-shared";

/**
 * Custom drawings: annotation shapes on a scatter chart whose axes, grid and single point are hidden, so only the
 * shapes show. Shapes sit at fixed pixel positions on a 740 by 460 drawing; `autoScale` fits them to the chart's size
 * and `scaleText` scales their text with them, so labels and legends keep clear of the shapes on a phone.
 */
export const WIDTH = 740;
const HEIGHT = 460;

const HIDDEN: Attrs = {
  showYAxisValues: "0",
  showXAxisValues: "0",
  divLineAlpha: "0",
  vDivLineAlpha: "0",
  showXAxisLine: "0",
  showYAxisLine: "0",
  showAlternateHGridColor: "0",
  showValues: "0",
  adjustDiv: "0",
  numDivLines: "0",
  numVDivLines: "0",
  canvasBorderAlpha: "0",
  showCanvasBorder: "0",
  showLegend: "0",
  showToolTip: "1",
  xAxisMinValue: "0",
  xAxisMaxValue: "1",
  yAxisMinValue: "0",
  yAxisMaxValue: "1",
  chartTopMargin: "0",
  chartBottomMargin: "0",
  chartLeftMargin: "0",
  chartRightMargin: "0",
  canvasTopPadding: "0",
  canvasBottomPadding: "0",
  canvasLeftPadding: "0",
  canvasRightPadding: "0",
};

/** The dataSource of a drawing: the hidden chart and the shapes as one annotation group. */
export function drawingSource(ctx: BuildContext, items: Attrs[], extra: Attrs = {}): Attrs {
  return {
    chart: chart(ctx, { ...HIDDEN, ...extra }),
    categories: [{ category: [{ label: " ", x: "0" }] }],
    dataset: [{ data: [{ x: "0.5", y: "0.5", alpha: "0" }], anchorAlpha: "0", anchorBgAlpha: "0", anchorRadius: "0" }],
    annotations: { autoScale: "1", scaleText: "1", origW: String(WIDTH), origH: String(HEIGHT), groups: [{ id: "drawing", items }] },
  };
}

/** How the Code tab prints the annotations: the shapes come from the variable `items` the code builds. */
export const ANNOTATIONS_CODE = `{ autoScale: "1", scaleText: "1", origW: "${WIDTH}", origH: "${HEIGHT}", groups: [{ id: "drawing", items }] }`;

/** Whether a dataSource is a drawing made by `drawingSource`. */
export function isDrawing(dataSource: unknown): boolean {
  const annotations = (dataSource as { annotations?: Attrs } | null)?.annotations;
  return annotations?.autoScale === "1" && annotations.origW === String(WIDTH) && annotations.origH === String(HEIGHT);
}

/** Pixels between the bottom of the caption's source line and the top of the drawing. */
const CAPTION_GAP = 8;

/** Whether a drawing of this size is narrower than the 560 px its text and its room for the caption were made for. */
export const isNarrow = (width: number, height: number) => Math.min(width / WIDTH, height / HEIGHT) < 560 / WIDTH;

/**
 * Where a drawing goes to clear the chart's caption, as a move and a scale on top of `autoScale`. The drawing keeps
 * CAPTION_ROOM units at its top for the caption, and that room shrinks with the drawing, but the caption keeps its pixel
 * size and wraps on a narrow chart. Given the chart's size, the bottom of its caption and the lowest pixel the drawing
 * may reach, this puts the top of that room's content just below the caption, shrinks the drawing only if it would
 * reach too low, and centres it across the chart. Null when the drawing already fits as drawn.
 */
export function clearCaption(
  width: number,
  height: number,
  captionBottom: number,
  bottom = height,
): { x: number; y: number; scale: number } | null {
  const fit = Math.min(width / WIDTH, height / HEIGHT);
  const top = captionBottom + CAPTION_GAP;
  if (CAPTION_ROOM * fit >= top && HEIGHT * fit <= bottom) return null;
  const scale = Math.max(0.5, Math.min(1, (bottom - top) / ((HEIGHT - CAPTION_ROOM) * fit)));
  return { x: (width - WIDTH * fit * scale) / 2, y: top - CAPTION_ROOM * fit * scale, scale };
}

/** Rounds every number in an SVG path to one decimal, which keeps the shapes exact at chart size and the config small. */
export const tidy = (path: string) => path.replace(/(\.\d)\d+/g, "$1");
