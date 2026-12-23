import type { Categorical, Real, Series, Source } from "@/lib/real-data/types";

/*
 * Real data for the Scrollable demos, keyed by slug. Every number and source comes from
 * `docs/real-world-data/scroll-pie-xy.md`, where the notes explain each choice.
 */

/** Years from one to another, both included, as category labels. */
const years = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Twice a month, the 1st and the 15th, through one year. */
const TWICE_MONTHLY = MONTHS.flatMap((m) => [`1 ${m}`, `15 ${m}`]);

export const SCROLL = {
  "scroll-column": {
    copy: {
      caption: "Daylight through the year: Tromsø and Singapore",
      source: ["US Naval Observatory", "timeanddate.com"],
      xAxis: "Date (2026)",
      yAxis: "Daylight",
      suffix: " h",
      range: { min: 0, max: 24, steps: 4 },
    },
    data: {
      kind: "categorical",
      categories: TWICE_MONTHLY,
      series: [
        { name: "Tromsø (69.6° N)", values: [0, 0.83, 5.15, 7.47, 9.57, 11.58, 14.02, 16.08, 18.75, 22.08, 24, 24, 24, 24, 20.87, 18.07, 15.38, 13.38, 11.13, 9.13, 6.55, 4.08, 0, 0] },
        { name: "Singapore (1.3° N)", values: [12.05, 12.05, 12.07, 12.08, 12.08, 12.1, 12.12, 12.13, 12.17, 12.18, 12.18, 12.2, 12.2, 12.18, 12.17, 12.15, 12.13, 12.12, 12.1, 12.08, 12.07, 12.07, 12.05, 12.05] },
      ],
    },
    note: "0 h means the sun does not rise that day, and 24 h means it does not set. The two calculators agree to within a minute.",
    sources: [
      {
        name: "US Naval Observatory: day and night in Tromsø, 2026",
        url: "https://aa.usno.navy.mil/calculated/durdaydark?year=2026&task=0&lat=69.6492&lon=18.9553&label=Tromso&tz=1.00&tz_sign=1&submit=Get+Data",
      },
      {
        name: "US Naval Observatory: day and night in Singapore, 2026",
        url: "https://aa.usno.navy.mil/calculated/durdaydark?year=2026&task=0&lat=1.2897&lon=103.8501&label=Singapore&tz=8.00&tz_sign=1&submit=Get+Data",
      },
      { name: "timeanddate.com: sunrise and sunset in Tromsø", url: "https://www.timeanddate.com/sun/norway/tromso?month=1&year=2026" },
      { name: "timeanddate.com: sunrise and sunset in Singapore", url: "https://www.timeanddate.com/sun/singapore/singapore?month=1&year=2026" },
    ],
  },
  "scroll-bar": {
    copy: { caption: "Melting and boiling points of 24 metals", source: ["Los Alamos National Laboratory", "WebElements"], xAxis: "Metal", yAxis: "Temperature", suffix: " °C" },
    data: {
      kind: "categorical",
      categories: ["Osmium", "Tantalum", "Molybdenum", "Niobium", "Ruthenium", "Hafnium", "Rhodium", "Vanadium", "Chromium", "Platinum", "Titanium", "Palladium", "Iron", "Cobalt", "Manganese", "Silver", "Magnesium", "Zinc", "Lead", "Tin", "Lithium", "Sodium", "Potassium", "Mercury"],
      series: [
        { name: "Melting point", values: [3033, 3017, 2623, 2477, 2334, 2233, 1964, 1910, 1907, 1768, 1668, 1555, 1538, 1495, 1246, 962, 650, 420, 327, 232, 181, 98, 64, -39] },
        { name: "Boiling point", values: [5008, 5458, 4639, 4744, 4150, 4603, 3695, 3407, 2671, 3825, 3287, 2963, 2861, 2927, 2061, 2162, 1090, 907, 1749, 2602, 1344, 883, 758, 357] },
      ],
    },
    note: "The metals are ranked by melting point. Mercury melts at −39 °C, so it is liquid at room temperature.",
    sources: [
      { name: "Los Alamos National Laboratory: periodic table, a page per metal", url: "https://www.lanl.gov/science-engineering/periodic-table/element/osmium" },
      { name: "WebElements: thermochemistry, a page per metal", url: "https://www.webelements.com/osmium/thermochemistry.html" },
      { name: "PubChem (NIH): element data, used as a cross-check", url: "https://pubchem.ncbi.nlm.nih.gov/rest/pug_view/data/element/26/JSON" },
    ],
  },
  "scroll-line": {
    copy: { caption: "Distance from Earth to Venus and Mars in 2026", source: ["NASA JPL Horizons", "Paris Observatory"], xAxis: "Date (2026)", yAxis: "Distance from Earth", suffix: " M km" },
    data: {
      kind: "categorical",
      categories: TWICE_MONTHLY,
      series: [
        { name: "Venus", values: [255.8, 255.8, 254.3, 251.7, 247.9, 242.8, 234.7, 226.5, 215.2, 203.7, 187.9, 173.6, 156, 139.9, 119.7, 103, 82.9, 67.4, 52, 43, 41.9, 49.5, 63.8, 78.6] },
        { name: "Mars", values: [360.6, 358.7, 355.9, 353.2, 350.3, 347.2, 343.3, 340, 335.9, 332, 326.7, 321.7, 315.1, 308.4, 298.8, 289.6, 276.8, 264.7, 249.1, 234.1, 214.3, 196.8, 176.2, 157.9] },
      ],
    },
    note: "M km means million kilometres, from Earth's centre to the planet's at midnight UT. Venus comes closest on 25 October, at 40.8 M km.",
    sources: [
      {
        name: "NASA JPL Horizons: Venus from Earth, 2026",
        url: "https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=%27299%27&EPHEM_TYPE=%27OBSERVER%27&CENTER=%27500@399%27&START_TIME=%272026-01-01%27&STOP_TIME=%272026-12-31%27&STEP_SIZE=%271%20d%27&QUANTITIES=%2720%27",
      },
      {
        name: "NASA JPL Horizons: Mars from Earth, 2026",
        url: "https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=%27499%27&EPHEM_TYPE=%27OBSERVER%27&CENTER=%27500@399%27&START_TIME=%272026-01-01%27&STOP_TIME=%272026-12-31%27&STEP_SIZE=%271%20d%27&QUANTITIES=%2720%27",
      },
      {
        name: "Paris Observatory (IMCCE Miriade): Venus, 2026",
        url: "https://ssp.imcce.fr/webservices/miriade/api/ephemcc.php?-name=p:Venus&-ep=2026-01-01T00:00:00&-nbd=365&-step=1d&-observer=@500&-theory=INPOP&-mime=json",
      },
      {
        name: "Paris Observatory (IMCCE Miriade): Mars, 2026",
        url: "https://ssp.imcce.fr/webservices/miriade/api/ephemcc.php?-name=p:Mars&-ep=2026-01-01T00:00:00&-nbd=365&-step=1d&-observer=@500&-theory=INPOP&-mime=json",
      },
    ],
  },
  "scroll-area": {
    copy: { caption: "Countries in the Antarctic Treaty, 1961–2025", source: ["Antarctic Treaty Secretariat", "US State Department"], xAxis: "Year", yAxis: "Parties" },
    data: {
      kind: "categorical",
      categories: years(1961, 2025),
      series: [
        { name: "Consultative parties", values: [12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 13, 13, 13, 13, 14, 14, 16, 16, 18, 18, 20, 22, 25, 26, 26, 26, 26, 26, 26, 26, 26, 27, 27, 27, 27, 27, 27, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29] },
        { name: "Non-consultative parties", values: [1, 2, 2, 2, 3, 3, 4, 4, 4, 4, 5, 5, 5, 6, 7, 7, 6, 7, 8, 9, 11, 12, 12, 16, 14, 15, 17, 16, 14, 13, 14, 14, 16, 16, 16, 17, 17, 16, 17, 17, 18, 18, 18, 17, 17, 18, 18, 19, 19, 20, 21, 22, 22, 21, 24, 24, 24, 24, 25, 25, 25, 26, 27, 29, 29] },
      ],
    },
    note: "Counts are taken on 31 December of each year. Consultative parties take decisions, and the others attend without a vote.",
    sources: [
      { name: "Antarctic Treaty Secretariat: the parties", url: "https://www.ats.aq/devAS/Parties?lang=e" },
      { name: "US State Department: status of the treaty", url: "https://www.state.gov/wp-content/uploads/2025/04/website-1-Antarctic-Treaty.pdf" },
      { name: "Cool Antarctica: treaty countries", url: "https://www.coolantarctica.com/Antarctica%20fact%20file/science/antarctic-treaty-countries.php" },
      { name: "Hughes et al. (UCL): attaining consultative status", url: "https://discovery.ucl.ac.uk/id/eprint/10203169/" },
      { name: "NSF: Antarctic Journal of the United States, March 1988", url: "https://s3.amazonaws.com/Antarctica/AJUS/AJUSvXXIIIn1.pdf" },
      {
        name: "Universität Hamburg: the polar regions and the treaty",
        url: "https://www.klima-warnsignale.uni-hamburg.de/wp-content/uploads/pdf/de/polarregionen/warnsignal_klima-polarregionen-kapitel-5_1.pdf",
      },
      { name: "Netherlands treaty database: the Antarctic Treaty", url: "https://treatydatabase.overheid.nl/en/Treaty/Details/006926_p" },
    ],
  },
  "scroll-stacked-column": {
    copy: { caption: "Electrons in each shell, hydrogen to krypton", source: ["NIST", "WebElements"], category: "Symbol", xAxis: "Element", yAxis: "Electrons" },
    data: {
      kind: "categorical",
      categories: ["H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca", "Sc", "Ti", "V", "Cr", "Mn", "Fe", "Co", "Ni", "Cu", "Zn", "Ga", "Ge", "As", "Se", "Br", "Kr"],
      series: [
        { name: "1st shell (K)", values: [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2] },
        { name: "2nd shell (L)", values: [0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8] },
        { name: "3rd shell (M)", values: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 8, 9, 10, 11, 13, 13, 14, 15, 16, 18, 18, 18, 18, 18, 18, 18, 18] },
        { name: "4th shell (N)", values: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 2, 2, 1, 2, 2, 2, 2, 1, 2, 3, 4, 5, 6, 7, 8] },
      ],
      detail: {
        head: "Name",
        values: ["Hydrogen", "Helium", "Lithium", "Beryllium", "Boron", "Carbon", "Nitrogen", "Oxygen", "Fluorine", "Neon", "Sodium", "Magnesium", "Aluminium", "Silicon", "Phosphorus", "Sulfur", "Chlorine", "Argon", "Potassium", "Calcium", "Scandium", "Titanium", "Vanadium", "Chromium", "Manganese", "Iron", "Cobalt", "Nickel", "Copper", "Zinc", "Gallium", "Germanium", "Arsenic", "Selenium", "Bromine", "Krypton"],
      },
    },
    note: "Each column adds up to the element's atomic number. Chromium and copper move an electron from the fourth shell into the third.",
    sources: [
      {
        name: "NIST Atomic Spectra Database: ground states, hydrogen to krypton",
        url: "https://physics.nist.gov/cgi-bin/ASD/ie.pl?spectra=H-Kr&submit=Retrieve+Data&units=1&format=0&order=0&at_num_out=on&sp_name_out=on&ion_charge_out=on&el_name_out=on&shells_out=on&level_out=on&e_out=0",
      },
      { name: "WebElements: electron shells, a page per element", url: "https://www.webelements.com/chromium/atoms.html" },
    ],
  },
  "scroll-stacked-bar": {
    copy: { caption: "Paris 2024 Olympic medals, top 25 nations", source: ["IOC", "Olympedia"], xAxis: "Nation", yAxis: "Medals" },
    data: {
      kind: "categorical",
      categories: ["United States", "China", "Japan", "Australia", "France", "Netherlands", "Great Britain", "Republic of Korea", "Italy", "Germany", "New Zealand", "Canada", "Uzbekistan", "Hungary", "Spain", "Sweden", "Kenya", "Norway", "Ireland", "Brazil", "Iran", "Ukraine", "Romania", "Georgia", "Belgium"],
      series: [
        { name: "Gold", values: [40, 40, 20, 18, 16, 15, 14, 13, 12, 12, 10, 9, 8, 6, 5, 4, 4, 4, 4, 3, 3, 3, 3, 3, 3] },
        { name: "Silver", values: [44, 27, 12, 19, 26, 7, 22, 9, 13, 13, 7, 7, 2, 7, 4, 4, 2, 1, 0, 7, 6, 5, 4, 3, 1] },
        { name: "Bronze", values: [42, 24, 13, 16, 22, 12, 29, 10, 15, 8, 3, 11, 3, 6, 9, 3, 5, 3, 3, 10, 3, 4, 2, 1, 6] },
      ],
    },
    note: "Nations are ranked by gold medals first, as in the official table. The United States and China both won 40 golds.",
    sources: [
      { name: "IOC: Paris 2024 medal table", url: "https://www.olympics.com/en/olympic-games/paris-2024/medals" },
      { name: "Olympedia: Paris 2024", url: "https://www.olympedia.org/editions/63" },
    ],
  },
} satisfies Record<string, Real<Categorical>>;

/** Columns on the main value axis, drawn as columns or as a line, and an optional rate on a second axis. */
interface Combi {
  categories: readonly string[];
  series: readonly (Series & { plot: "column" | "line" })[];
  /** A measure with its own unit and scale, drawn as a line on the second value axis. */
  rate?: Series & { axis: string; decimals: number; range: { min: number; max: number } };
  /** A second label for each category, for the tooltip and the data summary. */
  detail?: { head: string; values: readonly string[] };
}

/** Stacks side by side in every category, one group per stack, with an optional line on a second axis. */
interface Stacks {
  categories: readonly string[];
  groups: readonly { name: string; stacks: readonly Series[] }[];
  line?: Series & { axis: string; suffix: string; range: { min: number; max: number } };
}

const CFC_YEARS = years(2002, 2025);

const CFC_GROUPS = [
  {
    name: "NOAA",
    stacks: [
      { name: "NOAA, CFC-12", values: [543.2, 542.8, 542.4, 541.6, 540.1, 537.9, 535.5, 533, 529.6, 526.9, 524.2, 520.9, 518.4, 515.6, 512.3, 508.6, 505.6, 501.3, 497.2, 493.3, 489.6, 485.4, 481.5, 476.9] },
      { name: "NOAA, CFC-11", values: [255.8, 253.4, 251.3, 249.2, 247.2, 245, 242.9, 241.1, 239.2, 237.2, 235.2, 233.5, 232.1, 231, 230, 229, 228.2, 226.4, 223.9, 221.7, 219.5, 217.1, 214.5, 211.6] },
    ],
  },
  {
    name: "AGAGE",
    stacks: [
      { name: "AGAGE, CFC-12", values: [544.2, 544.2, 543.8, 543.2, 541.6, 539.4, 537.3, 534.8, 532.3, 529.7, 526.9, 524.1, 521.6, 518.3, 514.6, 511.5, 508.5, 504.6, 500.7, 496.8, 493.1, 489.2, 485.2, 481.2] },
      { name: "AGAGE, CFC-11", values: [255.5, 253.6, 251.7, 249.5, 247.2, 245.2, 243.3, 241.4, 239.6, 237.3, 235.4, 233.7, 232.3, 230.8, 229.4, 228.3, 227.4, 226, 223.8, 221.5, 219.1, 216.5, 213.9, 211.3] },
    ],
  },
];

const NOAA_CFC: readonly Source[] = [
  { name: "NOAA Global Monitoring Laboratory: global CFC-11", url: "https://gml.noaa.gov/aftp/data/hats/cfcs/cfc11/combined/HATS_global_F11.txt" },
  { name: "NOAA Global Monitoring Laboratory: global CFC-12", url: "https://gml.noaa.gov/aftp/data/hats/cfcs/cfc12/combined/HATS_global_F12.txt" },
];

const AGAGE_CFC: Source = { name: "AGAGE: data release of 14 August 2026", url: "https://doi.org/10.5281/zenodo.21924959" };

export const SCROLL_STACKS: Readonly<Record<string, Real<Stacks>>> = {
  "scroll-stacked-grouped-column": {
    copy: { caption: "CFCs in the air, measured by two networks", source: ["NOAA", "AGAGE"], xAxis: "Year", yAxis: "Concentration in the air", suffix: " ppt" },
    data: { categories: CFC_YEARS, groups: CFC_GROUPS },
    note: "Values are parts per trillion (ppt) of dry air. The two networks run their own stations and agree within 1%.",
    sources: [...NOAA_CFC, AGAGE_CFC, { name: "NOAA: how the global mean is built", url: "https://gml.noaa.gov/hats/combined/CFC11.html" }],
  },
  "scroll-stacked-grouped-column-line": {
    copy: { caption: "CFCs in the air, and how far they have fallen", source: ["NOAA", "AGAGE"], xAxis: "Year", yAxis: "Concentration in the air", suffix: " ppt" },
    data: {
      categories: CFC_YEARS,
      groups: CFC_GROUPS,
      line: { name: "Fall since 2002, both CFCs", axis: "Fall since 2002", suffix: "%", range: { min: 0, max: 20 }, values: [0, 0.4, 0.7, 1, 1.5, 2, 2.6, 3.1, 3.8, 4.4, 5, 5.6, 6.1, 6.6, 7.1, 7.7, 8.2, 8.9, 9.8, 10.5, 11.3, 12.1, 12.9, 13.8] },
    },
    note: "The line compares NOAA's total of the two gases with 2002. A rising line is good news: the Montreal Protocol at work.",
    sources: [...NOAA_CFC, AGAGE_CFC],
  },
};

export const SCROLL_COMBI: Readonly<Record<string, Real<Combi>>> = {
  "scroll-combination": {
    copy: { caption: "Oxford's sunshine, month by month, 1967–1984", source: ["University of Oxford", "Met Office"], xAxis: "Month", yAxis: "Sunshine", suffix: " h" },
    data: {
      categories: years(1967, 1984).flatMap((y) => MONTHS.map((m) => `${m} ${y}`)),
      series: [
        {
          name: "Sunshine in the month",
          plot: "column",
          values: [
            64.2, 88.2, 174.6, 130.8, 184.2, 232, 234.4, 167.1, 116.5, 95.1, 69.2, 70.6,
            50, 54, 148.5, 184.5, 155, 206.6, 136.2, 124, 114.9, 66.5, 47.9, 35.9,
            40, 78.1, 70.5, 221.3, 161.9, 276.9, 243.8, 157.5, 97.4, 112, 84.6, 35.6,
            34.5, 115.9, 120.8, 132.7, 224.8, 270.9, 192.4, 185.6, 157.3, 106.2, 64.7, 43.8,
            42.1, 69.5, 106, 122.9, 228.9, 143.5, 259.3, 134.2, 166.5, 135.2, 102, 29.8,
            41.8, 27.3, 144, 117.6, 141.9, 150.4, 168.7, 160.9, 129.1, 91.6, 80.6, 47.6,
            38.8, 74.1, 150.7, 167.7, 168, 249.5, 171.1, 192, 153.9, 95.1, 89.1, 62.9,
            56.3, 58.3, 101.7, 142.1, 191.4, 206.2, 187.8, 198.7, 146.5, 105.4, 52.9, 58.8,
            44.7, 57.8, 72.7, 131.4, 159.1, 301, 242.4, 218.6, 147, 120.7, 85.1, 34.4,
            70.3, 42.6, 107.8, 148.7, 172, 261.4, 254.2, 257.4, 118.2, 43.6, 54.1, 58.6,
            35.4, 74.4, 87.2, 157.9, 217.5, 123.2, 193.6, 123.4, 101.8, 107.3, 102.4, 45.2,
            53.6, 58.9, 128.1, 113.6, 202.8, 171.7, 146.4, 157.4, 159.3, 87.5, 77.3, 34.3,
            72, 67.3, 92.9, 126.4, 190.9, 166.6, 192.2, 167.4, 171, 117, 70, 59.7,
            84, 58.8, 86.7, 165.4, 228.7, 186.7, 168.9, 169, 136.4, 111.8, 61.4, 64.4,
            50.9, 75.3, 57.8, 110.4, 98.3, 122.8, 129, 199.8, 157.3, 101.9, 43.7, 57.5,
            55, 33.8, 144.7, 164.4, 187.2, 148.4, 151.4, 159.8, 141, 66.3, 68.5, 60.4,
            54.9, 74, 89.5, 150.5, 126.8, 180.3, 257.5, 214.5, 92.4, 119.7, 44.3, 62.9,
            86.1, 66, 48.8, 236.8, 143.4, 244.3, 249.4, 199.8, 99.6, 88.6, 53.8, 57.6,
          ],
        },
        {
          name: "12-month average",
          plot: "line",
          values: [
            120.2, 124.1, 128.5, 132.6, 128.4, 131.1, 138.2, 136.4, 132.1, 132.5, 133.2, 135.6,
            134.4, 131.5, 129.4, 133.8, 131.4, 129.3, 121.1, 117.5, 117.4, 115, 113.2, 110.3,
            109.5, 111.5, 105, 108.1, 108.6, 114.5, 123.5, 126.3, 124.8, 128.6, 131.7, 131.6,
            131.2, 134.3, 138.5, 131.1, 136.4, 135.9, 131.6, 133.9, 138.9, 138.4, 136.8, 137.5,
            138.1, 134.2, 133, 132.2, 132.5, 121.9, 127.5, 123.2, 124, 126.4, 129.5, 128.3,
            128.3, 124.8, 128, 127.5, 120.3, 120.8, 113.3, 115.5, 112.4, 108.8, 107, 108.5,
            108.2, 112.1, 112.7, 116.8, 119, 127.3, 127.5, 130.1, 132.1, 132.4, 133.1, 134.4,
            135.9, 134.6, 130.5, 128.3, 130.3, 126.7, 128.1, 128.6, 128, 128.9, 125.9, 125.5,
            124.5, 124.5, 122.1, 121.2, 118.5, 126.4, 131, 132.6, 132.7, 133.9, 136.6, 134.6,
            136.7, 135.4, 138.4, 139.8, 140.9, 137.6, 138.6, 141.8, 139.4, 133, 130.4, 132.4,
            129.5, 132.2, 130.4, 131.2, 135, 123.5, 118.4, 107.3, 105.9, 111.2, 115.2, 114.1,
            115.6, 114.3, 117.7, 114, 112.8, 116.9, 112.9, 115.8, 120.6, 118.9, 116.8, 115.9,
            117.4, 118.1, 115.2, 116.3, 115.3, 114.9, 118.7, 119.5, 120.5, 122.9, 122.3, 124.5,
            125.5, 124.7, 124.2, 127.5, 130.6, 132.3, 130.4, 130.5, 127.6, 127.2, 126.5, 126.9,
            124.1, 125.5, 123.1, 118.5, 107.6, 102.3, 99, 101.5, 103.3, 102.4, 101, 100.4,
            100.7, 97.3, 104.5, 109, 116.4, 118.6, 120.4, 117.1, 115.7, 112.8, 114.8, 115.1,
            115.1, 118.4, 113.8, 112.7, 107.6, 110.3, 119.1, 123.7, 119.6, 124.1, 122.1, 122.3,
            124.9, 124.2, 120.8, 128, 129.4, 134.7, 134.1, 132.8, 133.4, 130.8, 131.6, 131.2,
          ],
        },
      ],
    },
    note: "The line averages each month with the 11 before it. June 1975 is the sunniest month here, at 301 hours.",
    sources: [
      {
        name: "University of Oxford: Radcliffe monthly sunshine since 1880",
        url: "https://www.geog.ox.ac.uk/sites/default/files/2026-01/Oxford%20Radcliffe%20-%20monthly-sunshine-1880-to-date-%28updated-to-Dec_2025%29.csv",
      },
      { name: "Met Office: historic station data for Oxford", url: "https://www.metoffice.gov.uk/pub/data/weather/uk/climate/stationdata/oxforddata.txt" },
      { name: "University of Oxford: Radcliffe Meteorological Station data", url: "https://www.geog.ox.ac.uk/research/climate/rms/monthly-annual.html" },
    ],
  },
  "scroll-dual-axis": {
    copy: { caption: "Every men's World Cup, 1930–2026", source: ["FIFA", "RSSSF"], xAxis: "World Cup", yAxis: "Teams and matches" },
    data: {
      categories: ["1930", "1934", "1938", "1950", "1954", "1958", "1962", "1966", "1970", "1974", "1978", "1982", "1986", "1990", "1994", "1998", "2002", "2006", "2010", "2014", "2018", "2022", "2026"],
      series: [
        { name: "Teams", plot: "column", values: [13, 16, 15, 13, 16, 16, 16, 16, 16, 16, 16, 24, 24, 24, 24, 32, 32, 32, 32, 32, 32, 32, 48] },
        { name: "Matches", plot: "column", values: [18, 17, 18, 22, 26, 35, 32, 32, 32, 38, 38, 52, 52, 52, 52, 64, 64, 64, 64, 64, 64, 64, 104] },
      ],
      rate: {
        name: "Goals per match",
        axis: "Goals per match",
        decimals: 2,
        range: { min: 0, max: 6 },
        values: [3.89, 4.12, 4.67, 4, 5.38, 3.6, 2.78, 2.78, 2.97, 2.55, 2.68, 2.81, 2.54, 2.21, 2.71, 2.67, 2.52, 2.3, 2.27, 2.67, 2.64, 2.69, 2.96],
      },
      detail: { head: "Goals", values: ["70", "70", "84", "88", "140", "126", "89", "89", "95", "97", "102", "146", "132", "115", "141", "171", "161", "147", "145", "171", "169", "172", "308"] },
    },
    note: "Goals include extra time but not penalty shoot-outs. No World Cup was held in 1942 or 1946.",
    sources: [
      { name: "FIFA: match data for every World Cup", url: "https://api.fifa.com/api/v3/seasons?idCompetition=17" },
      { name: "RSSSF: every World Cup final tournament", url: "https://www.rsssf.org/tablesw/worldcup.html" },
      { name: "Opta Analyst: 2026 goals record, 20 July 2026", url: "https://theanalyst.com/?p=253539" },
      {
        name: "World Soccer Talk: goals at every World Cup, 24 July 2026",
        url: "https://worldsoccertalk.com/news/lionel-messi-and-kylian-mbappe-help-2026-world-cup-break-all-time-goals-record-how-it-compares-to-previous-editions/",
      },
    ],
  },
};
