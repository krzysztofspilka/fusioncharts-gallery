import { num, str, surface, table, type Attrs, type DataTable } from "@/lib/builders/shared";
import type { StoryView } from "@/lib/data-stories/types";
import { gallerySkin, type ChartMode } from "@/lib/skins";

/** The site's face, for the text inside the charts. */
const STORY_FONT = "Hanken Grotesk Variable, Hanken Grotesk, Helvetica, sans-serif";

/** The parts the data stories' charts share: the gallery's look, one set of colors, and the data table under each chart. */

const HUES = {
  light: { ink: "#1b1033", red: "#e53935", orange: "#f57c00", amber: "#c98a00", green: "#00897b", teal: "#0097a7", blue: "#1e88e5", violet: "#7127ea", pink: "#d81b60", quiet: "#c9c4d8", mark: "#6f6890" },
  dark: { ink: "#f4f5f9", red: "#ff6b64", orange: "#ffa040", amber: "#ffd54f", green: "#4db6ac", teal: "#4dd0e1", blue: "#64b5f6", violet: "#b388ff", pink: "#f06292", quiet: "#4b4a63", mark: "#a9a4c4" },
} as const;
export type Hue = keyof (typeof HUES)["light"];

/** A color by its name, tuned to the theme. `quiet` is for what a step wants in the background, `mark` for a dated moment. */
export const hue = (mode: ChartMode, name: Hue): string => HUES[mode][name];

export interface StoryLine {
  name: string;
  values: readonly (number | null)[];
  color: Hue;
  /** Drawn thin and pale, once a step has moved on from it. */
  quiet?: boolean;
  /** Not named at its end, where names would collide. */
  unnamed?: boolean;
}

/** A moment worth a mark of its own on the time axis, such as an eruption. */
export interface StoryMark {
  at: string;
  text: string;
  /** How high its words stand, from 0 at the top to 1 at the bottom. */
  height?: number;
}

/** The look every story chart shares: larger text than in the gallery, in the site's own face, and room for the trial mark. */
export const storySkin = ({ mode, narrow }: StoryView, extra: Attrs = {}): Attrs => ({
  ...gallerySkin(mode),
  baseFont: STORY_FONT,
  baseFontSize: narrow ? "12" : "14",
  labelFontSize: narrow ? "12" : "14",
  yAxisValueFontSize: narrow ? "12" : "14",
  valueFont: STORY_FONT,
  valueFontSize: narrow ? "12" : "15",
  valueFontBold: "1",
  valueFontColor: hue(mode, "ink"),
  legendItemFontSize: "13",
  chartBottomMargin: "28",
  ...extra,
});

interface LineOptions {
  /** The lowest and the highest value of the axis, the same in every step so nothing jumps. */
  range: readonly [number, number];
  marks?: readonly StoryMark[];
  /** Room for a name of this many letters, whatever names a step shows, so the lines keep their width from step to step. */
  letters?: number;
  extra?: Attrs;
}

/**
 * Lines that carry their names at their ends instead of in a legend, so a step can add one or push one back. The names
 * stand on points of their own, past the last label, and move apart where two lines end close together. A phone has no
 * room beside the lines, so it gets a legend.
 */
export const linesSource = (view: StoryView, labels: readonly string[], lines: readonly StoryLine[], { range: [low, high], marks = [], letters = 0, extra = {} }: LineOptions): Attrs => {
  const { mode, narrow } = view;
  const longest = Math.max(...lines.filter((line) => !line.unnamed).map((line) => line.name.length), letters);
  // The share of the chart the longest name takes, about eight pixels a letter on a chart of 760.
  const room = narrow || !longest ? 0 : Math.ceil(labels.length * Math.min(0.3, (longest * 8.4 + 20) / 700));
  const spot = labels.length + Math.floor(room / 2);
  const gap = (high - low) * 0.055;
  const ends = lines
    .filter((line) => !line.unnamed)
    .map((line) => ({ line, at: line.values.findLast((value) => value !== null) ?? low }))
    .sort((a, b) => a.at - b.at);
  // A name below the lowest value would stretch the axis.
  if (ends[0]) ends[0].at = Math.max(ends[0].at, low + gap / 2);
  for (let i = 1; i < ends.length; i++) ends[i].at = Math.max(ends[i].at, ends[i - 1].at + gap);

  return {
    chart: {
      ...storySkin(view),
      drawAnchors: "0",
      showLegend: narrow ? "1" : "0",
      drawCrossLine: "1",
      yAxisMinValue: str(low),
      yAxisMaxValue: str(high),
      ...extra,
    },
    categories: [
      {
        category: [
          ...labels.flatMap((label) => {
            const mark = marks.find(({ at }) => at === label);
            const line = { vline: "true", color: hue(mode, "mark"), thickness: "1", dashed: "1", label: mark?.text, labelPosition: str(mark?.height ?? 0.02), labelHAlign: "right", showLabelBorder: "0", labelBgColor: surface(mode), labelBgAlpha: "100" };
            return mark ? [{ label }, line] : [{ label }];
          }),
          ...Array.from({ length: room }, () => ({ label: " ", showLabel: "0" })),
        ],
      },
    ],
    dataset: [
      ...lines.map(({ name, values: list, color, quiet }) => ({
        seriesname: name,
        color: hue(mode, quiet ? "quiet" : color),
        lineThickness: quiet ? "1.5" : "3",
        // In a phone's legend the pale lines would all look the same.
        ...(quiet ? { includeInLegend: "0" } : {}),
        data: list.map((value) => (value === null ? {} : { value: str(value) })),
      })),
      ...(room === 0
        ? []
        : ends.map(({ line, at }) => ({
            seriesname: "",
            alpha: "0",
            includeInLegend: "0",
            valueFontColor: hue(mode, line.quiet ? "ink" : line.color),
            data: Array.from({ length: labels.length + room }, (_, i) => (i === spot ? { value: str(at - gap / 2), displayValue: line.name, showValue: "1", valuePosition: "above", valueFontColor: hue(mode, line.quiet ? "ink" : line.color), toolText: " " } : {})),
          }))),
    ],
  };
};

/** Bars or columns for one step: the ones it talks about in a color, the rest quiet. */
export const pickedSource = (view: StoryView, rows: readonly { label: string; value: number; show?: string; color?: Hue }[], extra: Attrs = {}): Attrs => ({
  chart: { ...storySkin(view), showValues: "1", ...extra },
  data: rows.map(({ label, value, show, color = "quiet" }) => ({ label, value: str(value), color: hue(view.mode, color), ...(show ? { displayValue: show } : {}) })),
});

export type Series = Readonly<Record<string, readonly (number | null)[]>>;

/** The years from `from` to `to`, or every fifth or tenth of them. */
export const years = (from: number, to: number, step = 1): string[] => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => String(from + i * step));

/** A series table: a row per label, a column per series. */
export const seriesTable = (caption: string, first: string, labels: readonly string[], series: Series, show: (n: number) => string = num): DataTable =>
  table(
    caption,
    [first, ...Object.keys(series)],
    labels.map((label, i) => [label, ...Object.values(series).map((list) => (list[i] == null ? "" : show(list[i])))]),
  );
