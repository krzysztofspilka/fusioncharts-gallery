import type { ChartMeta } from "@/lib/catalog/types";

/**
 * Map chart examples. They open from the Maps page (`/demos/maps/examples/<slug>`) in the same chart frame as the gallery,
 * with Code, Install and Shuffle, but stay out of the Charts gallery, its sidebar and its search.
 */
export const MAP_CHARTS: ChartMeta[] = [
  {
    slug: "bubble-map",
    title: "Bubble Map",
    type: "maps/world",
    packs: ["maps"],
    variant: "bubblemap",
    blurb: "Circles sized by value at exact locations",
    tags: ["map", "bubble", "markers", "locations", "geo"],
  },
  {
    slug: "diverging-choropleth",
    title: "Diverging Choropleth",
    type: "maps/usa",
    packs: ["maps"],
    variant: "divergingmap",
    blurb: "Above and below zero on a map",
    tags: ["map", "diverging", "change", "choropleth", "two-way scale"],
    family: "creative",
    related: ["drill-down-map", "honeycomb-tile-map", "correlation-matrix"],
  },
];
