import type { Builder } from "@/lib/builders/shared";
import { radarHeatMap, windRose } from "@/lib/builders/shapes-polar";
import { curvedColumns } from "@/lib/builders/shapes-columns";
import { violinPlot } from "@/lib/builders/shapes-violin";
import { wordCloud } from "@/lib/builders/shapes-words";

/*
 * Custom drawings that need no extra packages: shapes worked out in plain code and drawn with annotations on a
 * hidden scatter chart (see drawing.ts). Loaded only when one of their pages opens.
 */
export const variants: Record<string, Builder> = {
  "violin-plot": violinPlot,
  "word-cloud": wordCloud,
  "wind-rose": windRose,
  "radar-heat-map": radarHeatMap,
  "curved-columns": curvedColumns,
};
