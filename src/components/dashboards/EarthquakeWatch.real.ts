/**
 * The pages Earthquake Watch names under its maps. The data itself is in EarthquakeWatch.data.ts and
 * EarthquakeWatch.replay.ts, both written by scripts/earthquake-data.mjs.
 */
export const SOURCES = {
  comcat: { name: "USGS ComCat", url: "https://earthquake.usgs.gov/data/comcat/" },
  faults: { name: "USGS", url: "https://doi.org/10.5066/P9BCVRCK" },
  cgs: { name: "CGS", url: "https://maps.conservation.ca.gov/cgs/fam/" },
  census: { name: "2020 Census", url: "https://www.census.gov/geographies/reference-files/time-series/geo/centers-population.html" },
} as const;
