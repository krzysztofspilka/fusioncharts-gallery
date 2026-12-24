/**
 * The pages Taxi Fleet names under its charts. The real day itself is in TaxiFleet.data.ts, written by
 * scripts/taxi-fleet-data.mjs, whose header has the terms and the cross-check between the two.
 */
export const SOURCES = [
  { name: "NYC TLC trip records", url: "https://data.cityofnewyork.us/Transportation/2025-Yellow-Taxi-Trip-Data/irx2-vgm4" },
  { name: "TLC monthly reports", url: "https://www.nyc.gov/site/tlc/about/aggregated-reports.page" },
] as const;
