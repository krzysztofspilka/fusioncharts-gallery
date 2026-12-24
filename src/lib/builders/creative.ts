import type { Builder } from "@/lib/builders/shared";
import { dumbbell, lollipop, varWidth } from "@/lib/builders/creative-columns";
import { clock, pictogram } from "@/lib/builders/creative-kpi";
import { bump, slope, stream } from "@/lib/builders/creative-lines";
import { diverging, honeycomb } from "@/lib/builders/creative-maps";
import { rose, semiDonut, waffle } from "@/lib/builders/creative-pies";
import { serpentine } from "@/lib/builders/creative-project";
import { compass, forestPlot, networkWaterfall, stackedWaterfall, stripPlot } from "@/lib/builders/creative-part4";
import { animatedBubbleChart, barChartRace } from "@/lib/builders/creative-part4-motion";
import { connectedScatter, positiveNegativeArea, quadrantChart, scatterWithLabels, verticalLine } from "@/lib/builders/creative-part5";
import { arc, network, packedBubble, radialTree, venn } from "@/lib/builders/creative-relations";
import { beeswarm, parliament, polar, ridgeline, spiral } from "@/lib/builders/creative-xy";

/*
 * Creative demos: chart forms FusionCharts has no type for, drawn with a type it has. Each builder works out its
 * positions in code and returns the same steps as `code`, so the Code tab shows how the picture is made.
 */

/** Variant builders of the creative demos, loaded when one of their pages opens (see `ensureBuilders`). */
export const variants: Record<string, Builder> = {
  lollipop,
  dumbbell,
  varwidth: varWidth,
  bump,
  slope,
  stream,
  ridgeline,
  parliament,
  beeswarm,
  polar,
  spiral,
  semidonut: semiDonut,
  rose,
  waffle,
  pictogram,
  clock,
  packed: packedBubble,
  network,
  venn,
  arc,
  radialtree: radialTree,
  honeycomb,
  divergingmap: diverging,
  serpentine,
  "stacked-waterfall": stackedWaterfall,
  "network-waterfall": networkWaterfall,
  "strip-plot": stripPlot,
  "bar-chart-race": barChartRace,
  "forest-plot": forestPlot,
  compass,
  "animated-bubble-chart": animatedBubbleChart,
  "vertical-line": verticalLine,
  "posneg-area": positiveNegativeArea,
  "connected-scatter": connectedScatter,
  quadrant: quadrantChart,
  "scatter-with-labels": scatterWithLabels,
};
