import type { Categorical, Real } from "@/lib/real-data/types";

/** Each team's final position in every season, and the table points that put it there. */
interface Standings {
  categories: readonly string[];
  teams: readonly { name: string; positions: readonly number[]; points: readonly number[] }[];
}

/** A profile up through the air: the temperature at each altitude, the layers it passes through, and the axis limits. */
interface Profile {
  points: readonly { km: number; c: number }[];
  layers: readonly { name: string; from: number; to: number }[];
  /** Temperature limits across the chart, and the altitude at its top. */
  span: { min: number; max: number; top: number };
}

/** The length of every day of one year in whole minutes, from 1 January, and the names of the two halves around 12 hours. */
interface DayLength {
  year: number;
  minutes: readonly number[];
  names: readonly [string, string];
}

const SIX_NATIONS = [
  { name: "ESPN: Six Nations table, 2026", url: "https://www.espn.com/rugby/table/_/league/180659/season/2026" },
  { name: "ESPN: Six Nations table, 2025", url: "https://www.espn.com/rugby/table/_/league/180659/season/2025" },
  { name: "Wikipedia: 2026 Six Nations Championship", url: "https://en.wikipedia.org/wiki/2026_Six_Nations_Championship" },
  { name: "Wikipedia: 2025 Six Nations Championship", url: "https://en.wikipedia.org/wiki/2025_Six_Nations_Championship" },
];

/**
 * Real data for the creative Line & Area demos, keyed by slug. Only the creative builders import it, so it loads with
 * them. Every number and source comes from `docs/real-world-data/line-combination.md`.
 */
export const LINE_AREA_CREATIVE = {
  "bump-chart": {
    copy: { caption: "Six Nations final positions, 2019–2026", source: ["ESPN", "Wikipedia"], xAxis: "Championship", yAxis: "Final position" },
    data: {
      categories: ["2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"],
      teams: [
        { name: "England", positions: [2, 1, 5, 3, 4, 3, 2, 5], points: [18, 18, 10, 10, 10, 14, 20, 8] },
        { name: "France", positions: [4, 2, 2, 1, 2, 2, 1, 1], points: [10, 18, 16, 25, 20, 15, 21, 21] },
        { name: "Ireland", positions: [3, 3, 3, 2, 1, 1, 3, 2], points: [14, 14, 15, 21, 27, 20, 19, 19] },
        { name: "Italy", positions: [6, 6, 6, 6, 6, 5, 5, 4], points: [0, 0, 0, 4, 1, 11, 5, 9] },
        { name: "Scotland", positions: [5, 4, 4, 4, 3, 4, 4, 3], points: [9, 14, 15, 10, 15, 12, 11, 16] },
        { name: "Wales", positions: [1, 5, 1, 5, 5, 6, 6, 6], points: [23, 8, 20, 7, 6, 4, 3, 6] },
      ],
    },
    note: "Teams level on points are split by points difference. The 2020 championship finished in October 2020.",
    sources: [
      { name: "ESPN: Six Nations table, 2019", url: "https://www.espn.com/rugby/table/_/league/180659/season/2019" },
      ...SIX_NATIONS,
      { name: "Wikipedia: 2019 Six Nations Championship", url: "https://en.wikipedia.org/wiki/2019_Six_Nations_Championship" },
    ],
  } satisfies Real<Standings>,
  "slope-chart": {
    copy: { caption: "Six Nations table points, 2025 to 2026", source: ["ESPN", "Wikipedia"], xAxis: "Championship", suffix: " pts" },
    data: {
      kind: "categorical",
      categories: ["2025", "2026"],
      series: [
        { name: "France", values: [21, 21] },
        { name: "Ireland", values: [19, 19] },
        { name: "Scotland", values: [11, 16] },
        { name: "Italy", values: [5, 9] },
        { name: "England", values: [20, 8] },
        { name: "Wales", values: [3, 6] },
      ],
    },
    note: "Table points include bonus points, so they aren't simply four for each win. France won both championships.",
    sources: SIX_NATIONS,
  } satisfies Real<Categorical>,
  streamgraph: {
    copy: { caption: "How the periodic table filled up", source: ["PubChem", "Royal Society of Chemistry"], xAxis: "Decade of discovery", category: "Decade" },
    data: {
      kind: "categorical",
      categories: [
        "1730s", "1740s", "1750s", "1760s", "1770s", "1780s", "1790s", "1800s", "1810s", "1820s", "1830s", "1840s", "1850s", "1860s", "1870s",
        "1880s", "1890s", "1900s", "1910s", "1920s", "1930s", "1940s", "1950s", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s",
      ],
      series: [
        { name: "d-block", values: [1, 1, 1, 0, 2, 2, 3, 7, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 2, 1, 0, 0, 2, 1, 3, 3, 0, 0] },
        { name: "p-block", values: [0, 0, 0, 0, 3, 1, 0, 1, 2, 3, 0, 0, 0, 2, 1, 2, 5, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 4, 1] },
        { name: "s-block", values: [0, 0, 0, 1, 0, 0, 2, 5, 1, 0, 0, 0, 0, 3, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0] },
        { name: "f-block", values: [0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 2, 0, 0, 4, 4, 1, 2, 1, 0, 0, 6, 4, 2, 0, 0, 0, 0, 0] },
      ],
    },
    note: "Each element sits in the decade that at least two of three reference tables agree on. The 14 elements known before the 1730s are left out.",
    sources: [
      { name: "PubChem (NIH): periodic table data", url: "https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/CSV" },
      { name: "Royal Society of Chemistry: Periodic Table", url: "https://periodic-table.rsc.org/" },
      { name: "Wikipedia: Timeline of chemical element discoveries", url: "https://en.wikipedia.org/wiki/Timeline_of_chemical_element_discoveries" },
    ],
  } satisfies Real<Categorical>,
  "vertical-line-chart": {
    copy: { caption: "Air temperature up to 86 km high", source: ["NASA", "Virginia Tech"], xAxis: "Temperature (°C)", yAxis: "Altitude (km)" },
    data: {
      points: [
        { km: 0, c: 15 },
        { km: 11.0, c: -56.5 },
        { km: 20.1, c: -56.5 },
        { km: 32.2, c: -44.5 },
        { km: 47.4, c: -2.5 },
        { km: 51.4, c: -2.5 },
        { km: 71.8, c: -58.5 },
        { km: 86.0, c: -86.2 },
      ],
      layers: [
        { name: "Troposphere", from: 0, to: 11.0 },
        { name: "Stratosphere", from: 11.0, to: 51.4 },
        { name: "Mesosphere", from: 51.4, to: 86 },
      ],
      span: { min: -100, max: 20, top: 90 },
    },
    note: "The 1976 U.S. Standard Atmosphere, an idealized year-round mean for the middle latitudes. Real air is warmer or colder with the season and the place.",
    sources: [
      { name: "NASA NTRS: U.S. Standard Atmosphere, 1976", url: "https://ntrs.nasa.gov/api/citations/19770009539/downloads/19770009539.pdf" },
      { name: "Virginia Tech: Mason's standard atmosphere appendix", url: "https://archive.aoe.vt.edu/mason/Mason_f/CAtxtAppE7.pdf" },
      { name: "PDAS: Definition of the 1976 standard atmosphere", url: "https://www.pdas.com/atmosdef.html" },
      { name: "NOAA JetStream: Layers of the atmosphere", url: "https://www.noaa.gov/jetstream/atmosphere/layers-of-atmosphere" },
      { name: "UCAR: Layers of Earth's atmosphere", url: "https://scied.ucar.edu/learning-zone/atmosphere/layers-earths-atmosphere" },
    ],
  } satisfies Real<Profile>,
  "positive-negative-area": {
    copy: {
      caption: "Daylight in Reykjavík through 2026",
      source: ["NOAA", "timeanddate.com"],
      yAxis: "Hours above or below 12",
      suffix: " h",
      range: { min: -10, max: 10, steps: 4 },
    },
    data: {
      year: 2026,
      // Sunrise to sunset in whole minutes, two lines for each month from January.
      minutes: [
        264, 267, 271, 274, 278, 282, 286, 291, 295, 300, 305, 310, 315, 320, 325, 331,
        336, 342, 348, 353, 359, 365, 371, 377, 383, 390, 396, 402, 408, 415, 421,
        427, 434, 440, 447, 453, 460, 466, 473, 479, 486, 492, 499, 505, 512, 519, 525,
        532, 538, 545, 552, 558, 565, 571, 578, 584, 591, 598, 604,
        611, 617, 624, 630, 637, 643, 650, 656, 663, 670, 676, 683, 689, 696, 702, 709,
        715, 722, 728, 735, 741, 748, 754, 761, 767, 774, 781, 787, 794, 800, 807,
        813, 820, 826, 833, 839, 846, 853, 859, 866, 872, 879, 886, 892, 899, 905, 912,
        919, 925, 932, 939, 945, 952, 959, 965, 972, 979, 985, 992, 999, 1005,
        1012, 1019, 1025, 1032, 1039, 1045, 1052, 1058, 1065, 1072, 1078, 1085, 1091, 1098, 1105, 1111,
        1117, 1124, 1130, 1137, 1143, 1149, 1155, 1162, 1168, 1174, 1180, 1185, 1191, 1197, 1202,
        1208, 1213, 1218, 1223, 1228, 1232, 1237, 1241, 1245, 1248, 1252, 1255, 1258, 1261, 1263, 1265,
        1266, 1267, 1268, 1269, 1269, 1269, 1268, 1267, 1266, 1264, 1262, 1259, 1257, 1254,
        1251, 1247, 1243, 1239, 1235, 1230, 1226, 1221, 1216, 1211, 1206, 1200, 1195, 1189, 1183, 1177,
        1172, 1166, 1160, 1153, 1147, 1141, 1135, 1128, 1122, 1116, 1109, 1103, 1096, 1090, 1083,
        1077, 1070, 1064, 1057, 1051, 1044, 1037, 1031, 1024, 1018, 1011, 1005, 998, 991, 985, 978,
        972, 965, 958, 952, 945, 939, 932, 926, 919, 913, 906, 900, 893, 886, 880,
        873, 867, 860, 854, 848, 841, 835, 828, 822, 815, 809, 802, 796, 789, 783, 777,
        770, 764, 757, 751, 744, 738, 732, 725, 719, 712, 706, 699, 693, 687,
        680, 674, 667, 661, 654, 648, 642, 635, 629, 622, 616, 609, 603, 596, 590, 583,
        577, 570, 564, 557, 551, 544, 538, 531, 525, 518, 512, 506, 499, 493, 486,
        480, 473, 467, 460, 454, 447, 441, 435, 428, 422, 416, 409, 403, 397, 391, 385,
        379, 373, 367, 361, 355, 349, 343, 338, 332, 327, 321, 316, 311, 306,
        301, 297, 292, 288, 283, 279, 276, 272, 269, 265, 262, 260, 257, 255, 253, 251,
        250, 249, 248, 247, 247, 247, 247, 248, 249, 250, 252, 254, 256, 258, 261,
      ],
      names: ["Longer than 12 hours", "Shorter than 12 hours"],
    },
    note: "Sunrise to sunset, worked out with NOAA's solar equations and within a minute of timeanddate.com. The day passes 12 hours on 18 March and drops below it on 25 September.",
    sources: [
      { name: "NOAA: Solar calculation details", url: "https://gml.noaa.gov/grad/solcalc/calcdetails.html" },
      { name: "timeanddate.com: Sun in Reykjavík, 2026", url: "https://www.timeanddate.com/sun/iceland/reykjavik?year=2026" },
      { name: "USNO: Duration of daylight for one year", url: "https://aa.usno.navy.mil/data/Dur_OneYear" },
    ],
  } satisfies Real<DayLength>,
};
