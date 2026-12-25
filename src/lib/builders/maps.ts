import { chart, mix, num, str, surface, table, type BuildContext, type Builder } from "@/lib/builders/shared";
import { mapHover } from "@/lib/map-hover";

/**
 * The Bubble Map example on the Maps page. Marker x and y are positions on the world map's own canvas, not latitude and
 * longitude; these four were checked against the rendered map.
 */
const CITIES = [
  { id: "lon", label: "London", x: "340", y: "125", airport: "LHR" },
  { id: "ny", label: "New York", x: "200", y: "150", airport: "JFK" },
  { id: "tok", label: "Tokyo", x: "620", y: "165", airport: "HND" },
  { id: "syd", label: "Sydney", x: "650", y: "335", airport: "SYD" },
];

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

const bubbleMap: Builder = (ctx) => {
  const { meta, d } = ctx;
  return {
    config: {
      type: meta.type,
      dataSource: {
        // Every bubble in one colour, so size is the only signal.
        chart: worldChart(ctx, { useValuesForMarkers: "1", markerMaxRadius: "34", markerMinRadius: "10" }),
        markers: {
          shapes: [{ id: "bubble", type: "circle", fillColor: ctx.palette[0], fillAlpha: "70", showBorder: "1", borderColor: ctx.palette[0], borderThickness: "1.5" }],
          items: CITIES.map((c, i) => ({ id: c.id, label: c.label, x: c.x, y: c.y, value: str(d.cityUsers[i]), shapeid: "bubble", labelPos: "top", tooltext: `${c.label}: ${d.cityUsers[i]}K monthly active users` })),
        },
      },
    },
    table: table("Monthly active users by city.", ["City", "Monthly active users"], CITIES.map((c, i) => [c.label, `${num(d.cityUsers[i])}K`])),
    // The cities are real and the user counts are not, so the line under the chart says so.
    source: "Simulated data: sample user counts for four cities",
  };
};

export const mapVariants: Record<string, Builder> = {
  bubblemap: bubbleMap,
};
