import type { Real } from "@/lib/real-data/types";

/*
 * Real data for the creative XY & Distribution demos, keyed by slug. Only the lazy creative builders import it, so it
 * loads with them. Every number and source comes from `docs/real-world-data/scroll-pie-xy.md`.
 */

/** Each month as a bell curve: its average over the years, the spread around it, and its coolest and warmest year. */
interface Months {
  months: readonly { name: string; years: number; mean: number; sd: number; coolestYear: number; warmestYear: number }[];
}

/** One row of dots per group, every value its own dot. */
interface Rows {
  rows: readonly { name: string; values: readonly number[] }[];
  /** Fixed limits for the value axis, which runs across the chart. */
  span: { min: number; max: number };
}

/** Measurements of one quantity, each with one standard uncertainty, and the value that combines them all. */
interface Studies {
  studies: readonly { name: string; value: number; uncertainty: number }[];
  combined: { name: string; value: number; uncertainty: number };
  span: { min: number; max: number };
}

/** One path through the years: a point for each year, in order. */
interface Path {
  name: string;
  points: readonly { year: number; x: number; y: number }[];
  span: { x: readonly [number, number]; y: readonly [number, number] };
}

/** Items on two measures, split into four quarters where `split` crosses; the quarters' names run top left, top right, bottom left, bottom right. */
interface Quarters {
  items: readonly { name: string; x: number; y: number }[];
  split: { x: number; y: number };
  quarters: readonly [string, string, string, string];
  span: { x: readonly [number, number]; y: readonly [number, number] };
}

/** Named items of a few kinds on two measures, and one reference value along the x-axis. */
interface Named {
  items: readonly { name: string; kind: string; x: number; y: number }[];
  kinds: readonly string[];
  reference: { x: number; label: string };
  span: { x: readonly [number, number]; y: readonly [number, number] };
}

const WORLD_YEARS: readonly [number, number, number][] = [
  [1960, 47.8, 4.7], [1961, 50.3, 4.57], [1962, 53.2, 5.02], [1963, 53.7, 5.31], [1964, 54.3, 5.12], [1965, 54.0, 5.07],
  [1966, 54.6, 4.96], [1967, 55.1, 4.85], [1968, 55.6, 4.96], [1969, 56.0, 4.87], [1970, 56.3, 4.83], [1971, 56.0, 4.68],
  [1972, 57.2, 4.54], [1973, 57.7, 4.42], [1974, 58.1, 4.26], [1975, 58.3, 4.08], [1976, 58.6, 3.97], [1977, 59.2, 3.85],
  [1978, 59.5, 3.79], [1979, 60.2, 3.77], [1980, 60.5, 3.74], [1981, 60.9, 3.71], [1982, 61.3, 3.71], [1983, 61.5, 3.58],
  [1984, 61.9, 3.55], [1985, 62.2, 3.51], [1986, 62.7, 3.5], [1987, 63.2, 3.48], [1988, 63.4, 3.39], [1989, 63.8, 3.35],
  [1990, 64.0, 3.31], [1991, 64.1, 3.13], [1992, 64.3, 3.04], [1993, 64.4, 2.98], [1994, 64.3, 2.93], [1995, 64.9, 2.89],
  [1996, 65.2, 2.85], [1997, 65.5, 2.81], [1998, 65.7, 2.78], [1999, 66.0, 2.75], [2000, 66.4, 2.75], [2001, 66.8, 2.71],
  [2002, 67.1, 2.68], [2003, 67.4, 2.66], [2004, 67.7, 2.65], [2005, 68.1, 2.63], [2006, 68.6, 2.62], [2007, 69.0, 2.62],
  [2008, 69.3, 2.63], [2009, 69.7, 2.62], [2010, 70.1, 2.6], [2011, 70.4, 2.59], [2012, 70.8, 2.61], [2013, 71.1, 2.57],
  [2014, 71.4, 2.56], [2015, 71.6, 2.54], [2016, 71.9, 2.54], [2017, 72.1, 2.5], [2018, 72.4, 2.44], [2019, 72.6, 2.4],
  [2020, 71.9, 2.32], [2021, 70.9, 2.29], [2022, 72.6, 2.27], [2023, 73.2, 2.25],
];

export const XY_CREATIVE = {
  "ridgeline-chart": {
    copy: { caption: "Average daily high at Armagh by month, 1974–2003", source: ["Armagh Observatory", "Met Office"], category: "Month", xAxis: "Average daily high", suffix: " °C" },
    data: {
      months: [
        { name: "January", years: 30, mean: 7.1, sd: 1.6, coolestYear: 1985, warmestYear: 2002 },
        { name: "February", years: 30, mean: 7.7, sd: 1.6, coolestYear: 1986, warmestYear: 1998 },
        { name: "March", years: 30, mean: 9.8, sd: 1.3, coolestYear: 1979, warmestYear: 2003 },
        { name: "April", years: 30, mean: 12.3, sd: 1.2, coolestYear: 1986, warmestYear: 2003 },
        { name: "May", years: 30, mean: 15.3, sd: 1.1, coolestYear: 1979, warmestYear: 2001 },
        { name: "June", years: 30, mean: 17.7, sd: 1.2, coolestYear: 1987, warmestYear: 1976 },
        { name: "July", years: 30, mean: 19.6, sd: 1.6, coolestYear: 1988, warmestYear: 1989 },
        { name: "August", years: 30, mean: 19.4, sd: 1.7, coolestYear: 1986, warmestYear: 1995 },
        { name: "September", years: 30, mean: 16.6, sd: 0.9, coolestYear: 1974, warmestYear: 1991 },
        { name: "October", years: 30, mean: 13, sd: 1.2, coolestYear: 1981, warmestYear: 1995 },
        { name: "November", years: 30, mean: 9.7, sd: 1.2, coolestYear: 1977, warmestYear: 1994 },
        { name: "December", years: 30, mean: 7.6, sd: 1.4, coolestYear: 1976, warmestYear: 1988 },
      ],
    },
    note: "Each curve is a bell curve drawn from the month's 30 yearly averages. A narrow curve is a month that changes little from year to year.",
    sources: [
      { name: "Armagh Observatory: calibrated monthly maximum temperature", url: "https://climate.armagh.ac.uk/calibrated/airtemp/TMAXC-MON-C.DAT" },
      { name: "Met Office: historic station data for Armagh", url: "https://www.metoffice.gov.uk/pub/data/weather/uk/climate/stationdata/armaghdata.txt" },
      { name: "Armagh Observatory: calibrated air temperature", url: "https://climate.armagh.ac.uk/calibrated/airtemp/index.html" },
    ],
  } satisfies Real<Months>,
  "strip-plot": {
    copy: { caption: "Every women's Olympic 100 m final, 2008–2024", source: ["Olympedia", "ESPN"], category: "Final", xAxis: "Finishing time", suffix: " s" },
    data: {
      rows: [
        { name: "2008", values: [10.78, 10.98, 10.98, 11.03, 11.07, 11.14, 11.19, 11.2] },
        { name: "2012", values: [10.75, 10.78, 10.81, 10.85, 10.89, 10.94, 11, 11.01] },
        { name: "2016", values: [10.71, 10.83, 10.86, 10.86, 10.9, 10.92, 10.94, 11.8] },
        { name: "2020", values: [10.61, 10.74, 10.76, 10.91, 10.97, 10.99, 11.02, 11.12] },
        { name: "2024", values: [10.72, 10.87, 10.92, 10.96, 10.97, 10.99, 11.04, 13.84] },
      ],
      span: { min: 10.5, max: 14 },
    },
    note: "Each dot is one finalist. The 2020 Games were held in 2021, and the far dot in 2024 is a runner who pulled up during the race.",
    sources: [
      { name: "Olympedia: the 2024 final, and the four before it", url: "https://www.olympedia.org/results/2013815" },
      { name: "RunBlogRun: the 2008 final", url: "https://www.runblogrun.com/?p=1605" },
      { name: "Sky Sports: the 2008 final", url: "https://www.skysports.com/olympics/news/4001569/fraser-leads-jamaican-sweep" },
      { name: "ESPN: the 2012 final", url: "https://africa.espn.com/olympics/summer/2012/results/_/event/302/discipline/3" },
      { name: "ESPN: the 2016 final", url: "https://africa.espn.com/olympics/summer/2016/results/_/event/302/discipline/3" },
      { name: "ESPN: the 2020 final, held in 2021", url: "https://africa.espn.com/olympics/summer/2020/results/_/event/302/discipline/3" },
      { name: "Track & Field News: the 2024 final", url: "https://trackandfieldnews.com/?p=134375" },
      { name: "CITIUS MAG: the 2024 final", url: "https://citiusmag.com/articles/julien-alfred-100m-olympic-champion-paris-2024" },
    ],
  } satisfies Real<Rows>,
  "forest-plot": {
    copy: { caption: "Measuring the gravitational constant, G", source: ["original papers", "CODATA"], category: "Measurement", xAxis: "G (× 10⁻¹¹ m³ kg⁻¹ s⁻²)" },
    data: {
      studies: [
        { name: "Univ. of Washington 2000", value: 6.674215, uncertainty: 0.000092 },
        { name: "Univ. of Zurich 2006", value: 6.674252, uncertainty: 0.000124 },
        { name: "LENS cold atoms 2014", value: 6.67191, uncertainty: 0.00099 },
        { name: "HUST time-of-swing 2018", value: 6.674184, uncertainty: 0.000078 },
        { name: "HUST acceleration 2018", value: 6.674484, uncertainty: 0.000077 },
      ],
      combined: { name: "CODATA 2022 value", value: 6.6743, uncertainty: 0.00015 },
      span: { min: 6.67, max: 6.676 },
    },
    note: "Error bars show one standard uncertainty. The measurements disagree by more than their error bars, which is why G is the least precisely known fundamental constant.",
    sources: [
      { name: "Gundlach and Merkowitz (2000), arXiv", url: "https://arxiv.org/abs/gr-qc/0006043" },
      { name: "Schlamminger et al. (2006), arXiv", url: "https://arxiv.org/abs/gr-qc/0609027" },
      { name: "Rosi et al. (2014), arXiv", url: "https://arxiv.org/abs/1412.7954" },
      { name: "Li et al. (2018), Nature", url: "https://ideas.repec.org/a/nat/nature/v560y2018i7720d10.1038_s41586-018-0431-5.html" },
      { name: "CODATA 2018 (NIST): table XXIX", url: "https://physics.nist.gov/cuu/pdf/RevModPhys.93.025010.pdf" },
      { name: "NIST: CODATA 2022 value of G", url: "https://physics.nist.gov/cgi-bin/cuu/Value?bg" },
      { name: "Particle Data Group (2024): physical constants", url: "https://pdg.lbl.gov/2024/reviews/rpp2024-rev-phys-constants.pdf" },
    ],
  } satisfies Real<Studies>,
  "connected-scatter": {
    copy: { caption: "Longer lives and fewer births worldwide", source: ["UN World Population Prospects", "World Bank"], xAxis: "Life expectancy at birth (years)", yAxis: "Births per woman" },
    data: {
      name: "World",
      points: WORLD_YEARS.map(([year, x, y]) => ({ year, x, y })),
      span: { x: [45, 75], y: [2, 5.5] },
    },
    note: "Each point is one year, from the UN's 2024 revision. The World Bank's fertility figures match. Its life expectancy runs up to three years higher before 2005, since it is a weighted average of countries.",
    sources: [
      { name: "UN: World Population Prospects 2024, downloads", url: "https://population.un.org/wpp/downloads" },
      { name: "World Bank: fertility rate, world", url: "https://data.worldbank.org/indicator/SP.DYN.TFRT.IN?locations=1W" },
      { name: "World Bank: life expectancy at birth, world", url: "https://data.worldbank.org/indicator/SP.DYN.LE00.IN?locations=1W" },
    ],
  } satisfies Real<Path>,
  "quadrant-chart": {
    copy: {
      caption: "Vitamin C and fiber in ten fruits",
      source: ["USDA", "FSANZ"],
      category: "Fruit",
      xAxis: "Fiber per 100 g (g)",
      yAxis: "Vitamin C per 100 g (mg)",
    },
    data: {
      items: [
        { name: "Guava", x: 5.4, y: 228 },
        { name: "Kiwifruit", x: 3.0, y: 92.7 },
        { name: "Orange", x: 2.4, y: 53.2 },
        { name: "Pineapple", x: 1.4, y: 47.8 },
        { name: "Papaya", x: 1.7, y: 60.9 },
        { name: "Raspberries", x: 6.5, y: 26.2 },
        { name: "Blackberries", x: 5.3, y: 21.0 },
        { name: "Pear", x: 3.1, y: 4.3 },
        { name: "Apple", x: 2.4, y: 4.6 },
        { name: "Grapes", x: 0.9, y: 3.2 },
      ],
      split: { x: 2.7, y: 37 },
      quarters: ["More vitamin C", "More of both", "Less of both", "More fiber"],
      span: { x: [-0.5, 7], y: [0, 250] },
    },
    note: "Values are per 100 g of raw fruit, and the lines cross at the median of each measure. Australia's food database puts every fruit in the same quarter.",
    sources: [
      { name: "USDA FoodData Central: guava", url: "https://fdc.nal.usda.gov/food-details/173044/nutrients" },
      { name: "USDA FoodData Central: kiwifruit", url: "https://fdc.nal.usda.gov/food-details/168153/nutrients" },
      { name: "USDA FoodData Central: orange", url: "https://fdc.nal.usda.gov/food-details/169097/nutrients" },
      { name: "USDA FoodData Central: pineapple", url: "https://fdc.nal.usda.gov/food-details/169124/nutrients" },
      { name: "Food Standards Australia New Zealand: guava", url: "https://www.foodstandards.gov.au/science-data/food-nutrient-databases/afcd/search/food/F004286" },
      { name: "Food Standards Australia New Zealand: orange", url: "https://www.foodstandards.gov.au/science-data/food-nutrient-databases/afcd/search/food/F006277" },
    ],
  } satisfies Real<Quarters>,
  "scatter-with-labels": {
    copy: {
      caption: "Density and gravity of the eight planets",
      source: ["NASA", "Astronomy Notes"],
      category: "Planet",
      xAxis: "Mean density (g/cm³)",
      yAxis: "Gravity at the equator (m/s²)",
    },
    data: {
      items: [
        { name: "Mercury", kind: "Rocky", x: 5.43, y: 3.7 },
        { name: "Venus", kind: "Rocky", x: 5.24, y: 8.9 },
        { name: "Earth", kind: "Rocky", x: 5.51, y: 9.8 },
        { name: "Mars", kind: "Rocky", x: 3.93, y: 3.7 },
        { name: "Jupiter", kind: "Gas giant", x: 1.33, y: 24.8 },
        { name: "Saturn", kind: "Gas giant", x: 0.69, y: 10.4 },
        { name: "Uranus", kind: "Ice giant", x: 1.27, y: 8.9 },
        { name: "Neptune", kind: "Ice giant", x: 1.64, y: 11.1 },
      ],
      kinds: ["Rocky", "Gas giant", "Ice giant"],
      reference: { x: 1, label: "Water" },
      span: { x: [0, 6], y: [0, 30] },
    },
    note: "Gravity at the equator is worked out from each planet's mass and equatorial radius, without its spin. Saturn is the only planet less dense than water.",
    sources: [
      { name: "NASA: Planetary fact sheet", url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/" },
      { name: "NASA JPL: Planetary physical parameters", url: "https://ssd.jpl.nasa.gov/planets/phys_par.html" },
      { name: "Astronomy Notes: Planet tables", url: "https://www.astronomynotes.com/tables/tablesb.htm" },
    ],
  } satisfies Real<Named>,
} satisfies Record<string, Real>;
