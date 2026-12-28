import { chart, mix, str, surface, table, type BuildContext, type Builder } from "@/lib/builders/shared";
import { mapHover } from "@/lib/map-hover";
import { cited, copyAttrs } from "@/lib/real-data";
import { MAPS } from "@/lib/real-data/maps";

/** Quiet land, so the bubbles carry the picture. Countries hold no data, so under the shared map hover rule they stay still. */
const worldChart = (ctx: BuildContext, extra: Record<string, unknown> = {}) => {
  const land = mix(surface(ctx.mode), ctx.ink.subtext, ctx.mode === "dark" ? 0.3 : 0.18);
  return chart(ctx, {
    fillColor: land,
    nullEntityColor: land,
    entityBorderColor: surface(ctx.mode),
    entityBorderThickness: "0.6",
    ...mapHover(ctx.mode),
    showEntityToolTip: "0",
    showLabels: "0",
    showMarkerLabels: "1",
    markerFontColor: ctx.ink.text,
    markerFontSize: "12",
    showLegend: "0",
    ...extra,
  });
};

/** Each region has a color of its own, and these cities carry their name, on the side with room for it. */
const REGIONS = ["East Asia", "South Asia", "Southeast Asia", "Middle East", "Africa", "Europe", "North America", "Latin America"];
const NAMED: Readonly<Record<string, string>> = {
  Jakarta: "bottom",
  Tokyo: "right",
  "New Delhi": "top",
  Cairo: "left",
  "São Paulo": "left",
  "Mexico City": "left",
  Moscow: "top",
  "New York": "right",
  "Los Angeles": "left",
  Lagos: "top",
  London: "left",
  "Buenos Aires": "right",
  Johannesburg: "right",
};
/** The radius of the largest circle, in the map's own units. */
const LARGEST = 21;

const bubbleMap: Builder = (ctx) => {
  const set = MAPS["bubble-map"];
  const cities = set.data.cities;
  const color = (region: string) => ctx.palette[REGIONS.indexOf(region)];
  const millions = (people: number) => (people / 1000).toFixed(1);
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: worldChart(ctx, { ...copyAttrs(set.copy), autoScaleMarkers: "1", markerFontSize: "11" }),
        markers: {
          shapes: REGIONS.map((region, i) => ({ id: `region-${i}`, type: "circle", fillColor: color(region), fillAlpha: "62", showBorder: "1", borderColor: color(region), borderThickness: "1" })),
          // The largest come first, so a small circle is never hidden under a large one.
          items: cities.map((c) => ({
            id: c.name,
            label: NAMED[c.name] ? c.name : "",
            x: str(c.x),
            y: str(c.y),
            // The area of a circle stands for the population, so the radius grows with its square root.
            radius: (LARGEST * Math.sqrt(c.people / cities[0].people)).toFixed(1),
            shapeId: `region-${REGIONS.indexOf(c.region)}`,
            labelPos: NAMED[c.name] ?? "center",
            toolText: `<b>${c.name}</b>, ${c.region}<br/>${millions(c.people)} million people`,
          })),
        },
      },
    },
    table: table(`${set.copy.caption}.`, ["City", "Region", "People, millions"], cities.map((c) => [c.name, c.region, millions(c.people)])),
    ...cited(set),
  };
};

export const mapVariants: Record<string, Builder> = {
  bubblemap: bubbleMap,
};
