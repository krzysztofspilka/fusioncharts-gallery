import { surface } from "@/lib/builders/shared";
import { demoLook } from "@/lib/data-sources/look";
import { hoverFill, mapHover, rangeColor } from "@/lib/map-hover";
import { novaTokens, type ChartMode } from "@/lib/skins";

/** The world map that ships in the `fusioncharts` package. */
export const WORLD = "world";

/** How a map turns values into colors: bands, each with a color and a name, or a gradient from the lowest value up. */
export interface ColorRange {
  gradient: string;
  minvalue?: string;
  code?: string;
  color: { minvalue?: string; maxvalue: string; code: string; label?: string }[];
}

/** The world map's data source: a color range, then one value per region, by its id. */
export function worldSource(mode: ChartMode, caption: string, colorrange: ColorRange, values: readonly { id: string; value: number }[]) {
  const { ink } = novaTokens(mode);
  return {
    chart: {
      ...demoLook(mode),
      caption,
      ...mapHover(mode),
      entityBorderColor: surface(mode),
      entityBorderThickness: "1",
      // Each region shows its id and its value, in the card's own color, which reads on every band.
      showLabels: "1",
      includeValueInLabels: "1",
      labelSepChar: " ",
      baseFontColor: surface(mode),
      baseFontSize: "12",
      captionFontColor: ink.text,
      legendItemFontColor: ink.label,
      entityToolText: "$lName: $value",
      legendPosition: "bottom",
    },
    colorrange,
    data: values.map((region) => ({ id: region.id, value: String(region.value), ...hoverFill(rangeColor(region.value, colorrange), mode) })),
  };
}
