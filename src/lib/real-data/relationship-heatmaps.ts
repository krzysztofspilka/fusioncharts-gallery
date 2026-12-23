import type { Real } from "@/lib/real-data/types";

/**
 * Real data for the Advanced Heat Map, which loads with the heatmaps builder family. Only that builder imports it.
 * Every number and source comes from the appendix of `docs/real-world-data/custom.md`, which explains how the countries were chosen.
 */

/** One value per row and year, the dated events to mark, and the stops of a log colour scale. */
interface YearGrid {
  years: number[];
  rows: { name: string; values: number[] }[];
  /** An event's line sits at the start of its year, or at its end for an event in the last weeks of the year. */
  events: { year: number; label: string; at: "start" | "end" }[];
  stops: number[];
}

export const RELATIONSHIP_HEATMAPS = {
  "advanced-heat-map": {
    copy: { caption: "Solar's share of electricity, 2010 to 2024", source: ["Ember", "IRENA"], suffix: "%" },
    data: {
      years: [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024],
      rows: [
        { name: "Spain", values: [2.41, 3.22, 4.07, 4.65, 4.98, 5.0, 5.04, 5.29, 4.69, 5.58, 7.97, 10.0, 12.4, 17.4, 20.8] },
        { name: "Germany", values: [1.92, 3.3, 4.31, 4.86, 5.73, 5.96, 5.86, 6.01, 7.01, 7.54, 8.73, 8.52, 10.6, 12.6, 15.1] },
        { name: "Greece", values: [0.283, 1.04, 2.82, 6.47, 7.64, 7.64, 7.3, 7.28, 7.2, 9.24, 9.37, 9.68, 13.8, 18.2, 19.7] },
        { name: "Italy", values: [0.644, 3.62, 6.39, 7.55, 8.07, 8.2, 7.73, 8.35, 7.92, 8.17, 9.01, 8.77, 10.0, 11.7, 13.5] },
        { name: "Belgium", values: [0.623, 1.35, 2.64, 3.22, 4.06, 4.47, 3.68, 3.88, 5.28, 4.58, 5.79, 5.65, 7.29, 9.53, 11.3] },
        { name: "Czechia", values: [0.728, 2.52, 2.48, 2.36, 2.5, 2.74, 2.6, 2.56, 2.72, 2.71, 2.86, 2.69, 3.14, 3.81, 4.93] },
        { name: "Slovakia", values: [0.073, 1.41, 1.48, 2.07, 2.21, 1.92, 1.98, 1.86, 2.18, 2.09, 2.31, 2.26, 2.45, 2.07, 2.34] },
        { name: "Slovenia", values: [0.062, 0.44, 1.03, 1.39, 1.52, 1.82, 1.66, 1.75, 1.55, 1.89, 2.19, 2.89, 4.87, 6.3, 7.6] },
        { name: "Portugal", values: [0.393, 0.541, 0.858, 0.953, 1.22, 1.56, 1.47, 1.72, 1.73, 2.6, 3.35, 4.55, 7.6, 11.2, 15.0] },
        { name: "Austria", values: [0.133, 0.273, 0.495, 0.976, 1.28, 1.52, 1.7, 1.89, 2.26, 2.4, 2.96, 4.17, 5.88, 9.71, 10.4] },
        { name: "Switzerland", values: [0.136, 0.27, 0.44, 0.728, 1.2, 1.7, 2.18, 2.79, 2.94, 3.09, 3.8, 4.5, 6.25, 6.59, 7.23] },
        { name: "Romania", values: [0, 0, 0.017, 0.722, 2.5, 3.02, 2.83, 2.93, 2.76, 3.03, 3.13, 2.9, 3.63, 3.92, 6.49] },
        { name: "United Kingdom", values: [0.01, 0.065, 0.371, 0.561, 1.2, 2.22, 3.07, 3.39, 3.8, 3.8, 4.04, 3.94, 4.11, 4.74, 5.2] },
        { name: "France", values: [0.11, 0.41, 0.78, 0.9, 1.13, 1.35, 1.55, 1.6, 1.94, 2.12, 2.48, 2.78, 4.13, 4.36, 4.44] },
        { name: "Thailand", values: [0.037, 0.061, 0.295, 0.745, 1.11, 1.29, 1.89, 2.45, 2.42, 2.61, 2.71, 2.69, 2.69, 2.65, 4.19] },
        { name: "Netherlands", values: [0.051, 0.089, 0.186, 0.408, 0.715, 1.02, 1.4, 1.9, 3.28, 4.5, 7.03, 9.35, 13.9, 16.3, 17.8] },
        { name: "China", values: [0.017, 0.056, 0.072, 0.154, 0.407, 0.681, 1.09, 1.79, 2.48, 3.0, 3.37, 3.85, 4.86, 6.21, 8.37] },
        { name: "Hungary", values: [0, 0, 0.029, 0.066, 0.238, 0.462, 0.753, 1.06, 1.97, 4.38, 7.04, 10.5, 13.2, 19.5, 24.2] },
        { name: "Brazil", values: [0, 0, 0, 0.001, 0.003, 0.01, 0.015, 0.141, 0.575, 1.05, 1.71, 2.55, 4.45, 7.15, 9.4] },
        { name: "United Arab Emirates", values: [0.019, 0.021, 0.023, 0.077, 0.264, 0.235, 0.244, 0.554, 0.881, 2.64, 3.77, 4.19, 4.98, 8.6, 8.05] },
        { name: "Taiwan", values: [0.009, 0.025, 0.064, 0.127, 0.203, 0.329, 0.42, 0.617, 0.966, 1.45, 2.23, 2.87, 3.78, 4.7, 5.27] },
        { name: "Poland", values: [0, 0, 0, 0, 0.006, 0.037, 0.072, 0.1, 0.177, 0.435, 1.25, 2.2, 4.65, 6.71, 10.3] },
        { name: "Sweden", values: [0.007, 0.007, 0.012, 0.026, 0.033, 0.062, 0.09, 0.14, 0.251, 0.404, 0.641, 0.891, 1.14, 1.87, 2.42] },
        { name: "Canada", values: [0.042, 0.09, 0.138, 0.229, 0.325, 0.438, 0.45, 0.494, 0.528, 0.572, 0.621, 0.784, 0.863, 1.1, 1.23] },
        { name: "Norway", values: [0, 0, 0, 0, 0, 0.008, 0.011, 0.02, 0.038, 0.066, 0.08, 0.088, 0.133, 0.258, 0.378] },
      ],
      events: [{ year: 2015, label: "Paris Agreement adopted", at: "end" }],
      stops: [0, 0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30],
    } satisfies YearGrid,
    note: "Each cell is solar's share of all the electricity a country made that year. In every cell IRENA agrees with Ember within 10%, or both sit in the same band of the key below 0.1%.",
    sources: [
      { name: "Ember: yearly electricity data", url: "https://ember-energy.org/data/yearly-electricity-data/" },
      { name: "Ember: global yearly generation (CSV)", url: "https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv" },
      {
        name: "IRENA: Renewable Energy Statistics 2026",
        url: "https://pxweb.irena.org/pxweb/en/IRENASTAT/IRENASTAT__Power%20Capacity%20and%20Generation/Country_ELECSTAT_2026_H2_PX.px/",
      },
      { name: "Destatis: solar's record share in Germany, 2024", url: "https://www.destatis.de/DE/Presse/Pressemitteilungen/2025/07/PD25_N034_43.html" },
      { name: "UN Treaty Collection: Paris Agreement", url: "https://treaties.un.org/Pages/ViewDetails.aspx?src=TREATY&mtdsg_no=XXVII-7-d&chapter=27&clang=_en" },
      { name: "Clean Energy Wire: nations approve the Paris Agreement", url: "https://www.cleanenergywire.org/news/cop21-day-13" },
    ],
  },
} satisfies Record<string, Real>;
