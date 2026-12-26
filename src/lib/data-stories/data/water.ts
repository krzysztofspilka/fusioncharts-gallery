/**
 * Who has safe drinking water at home, 2000 to 2024.
 *
 * From the WHO/UNICEF Joint Monitoring Programme, 2025 update: https://washdata.org. `WORLD` comes through Our World in
 * Data (CC BY 4.0) and matches the numbers the program published in August 2025: 2.2 billion people gained safe water
 * since 2000, and 2.1 billion are without it. `REGIONS` multiplies each region's share, from the UN's SDG database, by
 * its population, from the World Bank (CC BY 4.0). A few small territories have no population there. The series for
 * Eastern and South-Eastern Asia jumps in 2015 and in 2024, so it isn't used.
 */
export const FIRST = 2000;
export const LAST = 2024;

/** Billions of people, by the best source of drinking water they have. */
export const WORLD = {
  /** At home, there when needed, and free from contamination: what the program calls safely managed. */
  Safe: [3.775, 3.841, 3.912, 3.984, 4.057, 4.132, 4.207, 4.282, 4.359, 4.452, 4.546, 4.646, 4.746, 4.848, 4.952, 5.056, 5.16, 5.264, 5.367, 5.467, 5.562, 5.651, 5.74, 5.829, 6.017],
  /** Protected and close by, but it misses one of the three. The program calls it basic. */
  Nearby: [1.253, 1.275, 1.309, 1.335, 1.361, 1.384, 1.411, 1.439, 1.468, 1.481, 1.494, 1.504, 1.512, 1.518, 1.523, 1.528, 1.531, 1.533, 1.536, 1.538, 1.54, 1.544, 1.548, 1.551, 1.447],
  /** Protected, but more than 30 minutes there and back. The program calls it limited. */
  Far: [0.162, 0.167, 0.171, 0.176, 0.181, 0.186, 0.191, 0.196, 0.201, 0.206, 0.212, 0.22, 0.226, 0.232, 0.239, 0.245, 0.251, 0.258, 0.264, 0.27, 0.276, 0.279, 0.28, 0.281, 0.287],
  /** An open well or spring. The program calls it unimproved. */
  Unprotected: [0.725, 0.717, 0.694, 0.676, 0.658, 0.644, 0.626, 0.609, 0.592, 0.575, 0.558, 0.542, 0.525, 0.508, 0.49, 0.473, 0.454, 0.434, 0.414, 0.395, 0.376, 0.355, 0.335, 0.317, 0.302],
  /** Straight from a river, a lake or a pond. */
  Surface: [0.247, 0.246, 0.243, 0.24, 0.237, 0.231, 0.227, 0.221, 0.214, 0.208, 0.202, 0.197, 0.191, 0.184, 0.176, 0.168, 0.16, 0.155, 0.148, 0.139, 0.131, 0.124, 0.117, 0.112, 0.106],
} as const satisfies Record<string, readonly number[]>;

/** Millions of people with and without safely managed water. */
export const REGIONS = {
  "Central and Southern Asia, without": [802, 799, 795, 791, 785, 778, 771, 762, 752, 742, 731, 720, 708, 694, 680, 665, 649, 632, 615, 597, 579, 559, 539, 516, 494],
  "Sub-Saharan Africa, without": [540, 553, 565, 577, 590, 603, 615, 628, 641, 653, 666, 681, 693, 706, 718, 729, 740, 752, 762, 775, 789, 803, 817, 832, 847],
  "Sub-Saharan Africa, with": [114, 119, 125, 131, 139, 146, 154, 163, 173, 183, 194, 203, 215, 228, 242, 257, 271, 287, 304, 319, 333, 348, 363, 378, 394],
} as const satisfies Record<string, readonly number[]>;
