/**
 * How warm the summers of the Northern Hemisphere were, June to August.
 *
 * `HEMISPHERE` is NASA's GISTEMP v4, land and sea together, in °C above or below the average of 1951 to 1980:
 * https://data.giss.nasa.gov/gistemp/. NOAA's own record has the same twelve summers at the top and the same last one
 * below that average, 1992.
 *
 * `COUNTRIES` counts the summers of 75 countries that lie north of the tropics, by how far each was from the country's
 * own average of 1951 to 1980. It is worked out from the monthly temperatures in Copernicus ERA5, which Our World in
 * Data publishes by country (CC BY 4.0). The weather stations of Berkeley Earth give nearly the same shares up to 2020,
 * where that record ends.
 */
export const FIRST = 1880;
export const LAST = 2026;

export const HEMISPHERE: readonly number[] = [
  -0.21, -0.11, -0.25, -0.14, -0.45, -0.41, -0.32, -0.34, -0.09, -0.12, -0.27, -0.13, -0.25, -0.22, -0.29, -0.22, -0.01, -0.03, -0.13, -0.2, -0.1, -0.05, -0.34, -0.48, -0.54,
  -0.24, -0.18, -0.43, -0.41, -0.44, -0.41, -0.39, -0.48, -0.5, -0.29, -0.13, -0.41, -0.41, -0.39, -0.34, -0.27, -0.16, -0.27, -0.28, -0.23, -0.25, -0.16, -0.13, -0.21, -0.32,
  -0.05, 0.1, -0.12, -0.2, -0.06, -0.09, 0.04, 0.15, -0.01, 0.04, 0.12, 0.21, 0, 0, 0.16, 0.14, -0.06, -0.03, 0.03, -0.12, -0.15, 0.09, 0.12, 0.22, -0.05, -0.03, -0.22, 0.13,
  0.07, 0.1, 0.13, 0.09, 0, 0.07, -0.15, -0.2, 0.1, 0.02, -0.07, 0.02, -0.02, -0.14, -0.08, 0.08, -0.14, -0.09, -0.22, 0.11, -0.12, 0.05, 0.14, 0.17, -0.01, 0.18, 0.07, -0.03,
  0.05, 0.23, 0.36, 0.27, 0.4, 0.41, -0.04, 0.12, 0.35, 0.47, 0.24, 0.46, 0.73, 0.33, 0.44, 0.61, 0.63, 0.69, 0.51, 0.74, 0.73, 0.67, 0.6, 0.69, 0.86, 0.73, 0.85, 0.73, 0.83,
  0.99, 1.1, 0.97, 0.89, 1.11, 1.12, 1.1, 1.12, 1.4, 1.46, 1.22, 1.54,
];

/** Degrees from the old average, each step one degree wide. The first one also holds the single summer below -3. */
export const STEPS = ["-3 to -2", "-2 to -1", "-1 to 0", "0 to 1", "1 to 2", "2 to 3", "3 to 4", "4 to 5"] as const;

/** Percent of the summers in each period, by step. */
export const COUNTRIES = {
  "1951 to 1980": [0.5, 6.1, 44.3, 41, 7.2, 0.8, 0, 0],
  "1983 to 1993": [0, 5.5, 30.5, 49.3, 13.1, 1.6, 0, 0],
  "1994 to 2004": [0, 0, 9.6, 45.8, 34.5, 8.1, 1.8, 0.1],
  "2005 to 2015": [0, 0.2, 3.4, 33.6, 46.4, 13.8, 2.4, 0.1],
  "2016 to 2026": [0, 0, 0.8, 8.5, 45.9, 32.5, 10.1, 2.2],
} as const satisfies Record<string, readonly number[]>;
