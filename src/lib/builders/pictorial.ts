import type { Builder } from "@/lib/builders/shared";
import { pictorialStacked } from "@/lib/builders/pictorial-body";
import { isotypeChart, pictorialBar } from "@/lib/builders/pictorial-icons";

/*
 * Pictorial charts: figures and objects drawn with annotations (see drawing.ts) and filled to their values. Annotations
 * have no clip path, so each filled part is its shape cut to size in code. Loaded only when one of their pages opens.
 */
export const variants: Record<string, Builder> = {
  "pictorial-stacked": pictorialStacked,
  "isotype-chart": isotypeChart,
  "pictorial-bar": pictorialBar,
};
