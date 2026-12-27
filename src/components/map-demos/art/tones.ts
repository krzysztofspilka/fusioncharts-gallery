import type { CSSProperties } from "react";

/** The Map explorer's tile, which is not an example and so has no slug in the catalog. */
export const ALL_MAPS_ART = "all-maps";

/** The land and coast colors of a picture, and so of its tile: from the palette of the charts, soft, and never the same twice in a row. */
const TONES = {
  sky: ["#4a90e2", "#8fc1ff"],
  teal: ["#1fb5a3", "#7fdccf"],
  green: ["#3fae6b", "#93d9ae"],
  amber: ["#d99a2b", "#f0c987"],
  coral: ["#ea6a4a", "#ffb39e"],
  pink: ["#d9548f", "#f5a8c9"],
  slate: ["#6b7a99", "#aab6cf"],
  violet: ["#8a6cff", "#b9a8ff"],
} as const;

const TONE_OF: Record<string, keyof typeof TONES> = {
  [ALL_MAPS_ART]: "teal",
  "air-traffic": "sky",
  "hurricane-tracker": "teal",
  outbreak: "slate",
  "power-grid-europe": "slate",
  "follow-the-sun": "amber",
  "trade-chokepoints": "sky",
  "wildfire-smoke": "coral",
  "grand-tour": "green",
  "song-contest": "pink",
  "sales-territories": "teal",
  "drought-monitor": "amber",
  "space-station": "sky",
  "route-map": "green",
  "bubble-map": "coral",
  "drill-down-map": "violet",
  "icon-map": "teal",
  "diverging-choropleth": "slate",
};

/** An example's color, for its icon in the sidebar. */
export const toneColor = (slug: string): string => TONES[TONE_OF[slug] ?? "slate"][0];

/** What a tile takes to be in its picture's color: the land, the coasts, and the block that slides out from under it. */
export function artTone(slug: string): CSSProperties {
  const [land, line] = TONES[TONE_OF[slug] ?? "slate"];
  return { "--map-land": land, "--map-line": line, "--pop": land } as CSSProperties;
}
