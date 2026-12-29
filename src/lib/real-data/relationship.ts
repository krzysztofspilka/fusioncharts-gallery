import type { Categorical, Real, RealData } from "@/lib/real-data/types";

/*
 * Real data for the Relationship & Hierarchy demos, keyed by slug. Every number and source comes from
 * `docs/real-world-data/relationship-gauges-interactive.md`, where the notes explain each choice. Advanced Heat Map
 * has its own module, `relationship-heatmaps.ts`, which loads with its builder family.
 */

/** Series over shared categories, for the marimekko, which the shared series builder draws. */
export const RELATIONSHIP = {
  marimekko: {
    copy: {
      caption: "Italy leads on World Heritage sites, China on natural ones",
      source: ["UNESCO", "national commissions"],
      xAxis: "Country (width shows total sites)",
      yAxis: "Share of each country's sites",
      category: "Country",
      suffix: " sites",
    },
    data: {
      kind: "categorical",
      categories: ["Italy", "China", "France", "Germany", "Spain"],
      series: [
        // Mixed sites at the bottom: a marimekko draws a zero above other segments with a height a hair below zero.
        { name: "Mixed", values: [0, 4, 2, 0, 2] },
        { name: "Natural", values: [6, 15, 7, 3, 4] },
        { name: "Cultural", values: [56, 42, 47, 52, 44] },
      ],
    },
    note: "Sites shared across borders count once for each country, as UNESCO counts them. The counts include the sites added in July 2026.",
    sources: [
      { name: "UNESCO: World Heritage sites by country", url: "https://whc.unesco.org/en/list/stat#s2" },
      { name: "UNESCO: Italy", url: "https://whc.unesco.org/en/statesparties/it" },
      { name: "UNESCO: China", url: "https://whc.unesco.org/en/statesparties/cn" },
      { name: "UNESCO: France", url: "https://whc.unesco.org/en/statesparties/fr" },
      { name: "UNESCO: Germany", url: "https://whc.unesco.org/en/statesparties/de" },
      { name: "UNESCO: Spain", url: "https://whc.unesco.org/en/statesparties/es" },
      {
        name: "Spain's foreign ministry: World Heritage in Spain",
        url: "https://www.exteriores.gob.es/RepresentacionesPermanentes/unesco/es/UNESCO%20en%20Espana/Paginas/Inscripciones%20UNESCO/Patrimonio-Mundial.aspx",
      },
      { name: "Italian National Commission for UNESCO: World Heritage", url: "https://www.unesco.it/it/iniziative-dellunesco/patrimonio-mondiale/" },
      { name: "China News Service: China's 61 World Heritage sites", url: "https://www.chinanews.com.cn/cul/2026/07-25/10666398.shtml" },
      {
        name: "French Ministry of Culture: French World Heritage sites",
        url: "https://www.culture.gouv.fr/thematiques/monuments-sites/monuments-historiques-sites-patrimoniaux/les-biens-francais-inscrits-sur-la-liste-du-patrimoine-mondial-de-l-unesco",
      },
      { name: "German Commission for UNESCO: sites in Germany", url: "https://www.unesco.de/orte/welterbe/welterbestaetten-in-deutschland/" },
      { name: "UNESCO: sites inscribed in 2026", url: "https://whc.unesco.org/en/newproperties/" },
    ],
  },
} satisfies Record<string, Real<RealData>>;

/** A grid of two kinds of category, each cell holding the space-separated names it counts. */
interface NamedGrid {
  rows: readonly string[];
  columns: readonly string[];
  /** One string per cell, row by row: the names the cell counts, separated by spaces, or "" for none. */
  cells: readonly (readonly string[])[];
  /** What a cell counts, for the data summary. */
  measure: string;
}

/** A two-level hierarchy: groups in their own colour, each split into leaves with a value. */
export interface Hierarchy {
  label: string;
  /** Column headings of the data summary: what a leaf is, and what its value counts. */
  leaf: string;
  measure: string;
  /** `short` is the name a narrow slice prints, with the full one in its tooltip. */
  groups: readonly { label: string; short?: string; hue: number; leaves: readonly { label: string; short?: string; value: number }[] }[];
}

/** Nodes and the flows between them. Each node has a theme palette position, or "loss" for the losses colour. */
export interface Flows {
  /** What the values measure, for the data summary. */
  measure: string;
  nodes: readonly string[];
  hues: readonly (number | "loss")[];
  links: readonly { from: string; to: string; value: number }[];
}

/** One value a day, from a Monday onwards. */
interface Daily {
  /** The first day, a Monday, as YYYY-MM-DD. */
  start: string;
  values: readonly number[];
}

/** Pearson correlation between every pair of measures, worked out from the raw records. */
interface Correlations {
  measures: readonly string[];
  /** How many records the matrix comes from. */
  records: number;
  matrix: readonly (readonly number[])[];
}

/** Two-way forecasts and what happened, one per year. */
interface Forecasts {
  classes: readonly string[];
  years: readonly { year: number; call: string; outcome: string }[];
}

/** Boxes placed on a 0 to 100 grid, each joined to its parent, in the colour of its branch. */
interface Tree {
  nodes: readonly { id: string; label: string; x: number; y: number; parent?: string; hue: number }[];
}

/** A grid of named categories: each cell's category, its level of strictness, the rule and an example. */
interface Categories {
  rows: readonly string[];
  columns: readonly string[];
  /** From the least strict to the most. */
  levels: readonly string[];
  cells: readonly { row: string; column: string; category: string; level: string; rule: string; example?: string }[];
}

/**
 * Points per event for each athlete, with the mark that scored them, such as 10.55 s, and the surname the tooltips
 * compare by.
 */
interface Scorecard extends Categorical {
  series: readonly { name: string; surname: string; values: readonly number[]; marks: readonly string[] }[];
}

/** Datasets with shapes of their own, one demo each, read by their builders by slug. */
export const RELATIONSHIP_SHAPES = {
  radar: {
    copy: {
      caption: "Decathlon world records, event by event",
      source: ["World Athletics", "Track & Field News"],
      category: "Event",
      suffix: " pts",
      range: { min: 600, max: 1100, steps: 5 },
    },
    data: {
      kind: "categorical",
      categories: ["100 m", "Long jump", "Shot put", "High jump", "400 m", "110 m hurdles", "Discus", "Pole vault", "Javelin", "1500 m"],
      series: [
        {
          name: "Kevin Mayer, 2018",
          surname: "Mayer",
          values: [963, 1010, 851, 850, 889, 1007, 882, 1051, 918, 705],
          marks: ["10.55 s", "7.80 m", "16.00 m", "2.05 m", "48.42 s", "13.75 s", "50.54 m", "5.45 m", "71.90 m", "4:36.11"],
        },
        {
          name: "Ashton Eaton, 2015",
          surname: "Eaton",
          values: [1040, 1030, 760, 813, 1060, 1015, 733, 972, 793, 829],
          marks: ["10.23 s", "7.88 m", "14.52 m", "2.01 m", "45.00 s", "13.69 s", "43.34 m", "5.20 m", "63.63 m", "4:17.52"],
        },
      ],
    },
    note: "Points come from each mark through the World Athletics scoring tables. They add up to 9,126 for Mayer and 9,045 for Eaton.",
    sources: [
      { name: "World Athletics: day one in Talence, 2018", url: "https://worldathletics.org/news/report/mayer-schafer-day-1-leaders-talence" },
      { name: "World Athletics: Mayer's world record", url: "https://worldathletics.org/news/report/decastar-talence-2018-mayer-world-record" },
      { name: "Track & Field News: 2018 decathlon world rankings", url: "https://trackandfieldnews.com/2018-mens-decathlon-world-rankings/" },
      { name: "IAAF: Beijing 2015 decathlon result sheet", url: "https://media.aws.iaaf.org/competitiondocuments/pdf/4875/AT-1500-M-u--0--.RS2.pdf" },
      {
        name: "Sports Illustrated: Eaton's world record in Beijing",
        url: "https://www.si.com/more-sports/2015/08/29/ashton-eaton-decathlon-world-record-track-and-field-world-championships-beijing-results",
      },
      { name: "Wikipedia: Decathlon scoring and all-time marks", url: "https://en.wikipedia.org/wiki/Decathlon" },
    ],
  } satisfies Real<Scorecard>,
  "heat-map": {
    copy: {
      caption: "The 1800s found more elements than any other era",
      source: ["RSC", "PubChem"],
      xAxis: "Era of discovery",
      yAxis: "Periodic-table block",
      category: "Block",
      suffix: " elements",
    },
    data: {
      rows: ["s-block", "p-block", "d-block", "f-block"],
      columns: ["Before 1700", "1700s", "1800s", "1900–1949", "1950 onwards"],
      cells: [
        ["", "H Be Sr", "He Li Na Mg K Ca Rb Cs Ba Ra", "Fr", ""],
        ["C P S As Sn Sb Pb Bi", "N O Cl Te", "B F Ne Al Si Ar Ga Ge Se Br Kr In I Xe Tl Po", "At Rn", "Nh Fl Mc Lv Ts Og"],
        ["Fe Cu Ag Au Hg", "Ti Cr Mn Co Ni Zn Y Zr Mo W Pt", "Sc V Nb Ru Rh Pd Cd La Ta Os Ir Ac", "Tc Hf Re", "Rf Db Sg Bh Hs Mt Ds Rg Cn"],
        ["", "U", "Ce Pr Nd Sm Gd Tb Dy Ho Er Tm Yb Th", "Pm Eu Lu Pa Np Pu Am Cm Bk", "Cf Es Fm Md No Lr"],
      ],
      measure: "Elements",
    },
    note: "Each element takes the era that two of the three sources agree on. Blocks follow the Royal Society of Chemistry, which puts lanthanum and actinium in the d-block.",
    sources: [
      { name: "Royal Society of Chemistry: Periodic Table, one page per element", url: "https://periodic-table.rsc.org/element/12/magnesium" },
      { name: "PubChem: periodic table data", url: "https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/CSV" },
      { name: "Elementymology: elements in order of discovery", url: "https://www.vanderkrogt.net/elements/chronology_list.php" },
    ],
  } satisfies Real<NamedGrid>,
  "tree-map": {
    copy: { caption: "Saturn has more known moons than all other planets combined", source: ["NASA", "Carnegie Science"], category: "Planet type", suffix: " moons" },
    data: {
      label: "Known moons",
      leaf: "Planet",
      measure: "Moons",
      groups: [
        { label: "Gas giants", hue: 7, leaves: [{ label: "Saturn", value: 293 }, { label: "Jupiter", value: 115 }] },
        { label: "Ice giants", hue: 4, leaves: [{ label: "Uranus", value: 29 }, { label: "Neptune", value: 16 }] },
        { label: "Rocky planets", hue: 2, leaves: [{ label: "Mars", value: 2 }, { label: "Earth", value: 1 }] },
      ],
    },
    note: "Counts are the moons recognized by December 2026. Earth has 1 and Mars has 2, so their tiles are too small for a label.",
    sources: [
      { name: "NASA: Jupiter moons", url: "https://science.nasa.gov/jupiter/jupiter-moons/" },
      { name: "NASA: Saturn moons", url: "https://science.nasa.gov/saturn/moons/" },
      { name: "NASA: Uranus moons", url: "https://science.nasa.gov/uranus/moons/" },
      { name: "NASA: Neptune moons", url: "https://science.nasa.gov/neptune/neptune-moons/" },
      { name: "NASA: Moons of the solar system", url: "https://science.nasa.gov/solar-system/moons/" },
      { name: "NASA: Moon facts", url: "https://science.nasa.gov/solar-system/moons/facts/" },
      { name: "Carnegie Science: Scott Sheppard's moon pages", url: "https://sites.google.com/carnegiescience.edu/sheppard/moons" },
      { name: "IAU Minor Planet Center: MPEC 2026-M19", url: "https://minorplanetcenter.net/mpec/K26/K26M19.html" },
    ],
  } satisfies Real<Hierarchy>,
  sunburst: {
    copy: { caption: "More than half of our 206 bones are in the limbs", source: ["NCI SEER", "OpenStax"], category: "Division", suffix: " bones" },
    data: {
      label: "Skeleton",
      leaf: "Region",
      measure: "Bones",
      groups: [
        {
          label: "Head and trunk",
          short: "Core",
          hue: 3,
          leaves: [
            { label: "Skull", value: 22 },
            { label: "Ear bones", short: "Ears", value: 6 },
            { label: "Hyoid", value: 1 },
            { label: "Spine", value: 26 },
            { label: "Rib cage", value: 25 },
          ],
        },
        {
          label: "Limbs and girdles",
          short: "Limbs",
          hue: 2,
          leaves: [
            { label: "Shoulder girdles", short: "Shoulder", value: 4 },
            { label: "Arms and hands", short: "Arms", value: 60 },
            { label: "Hip bones", value: 2 },
            { label: "Legs and feet", short: "Legs", value: 60 },
          ],
        },
      ],
    },
    note: "Head and trunk is the axial skeleton, and limbs and girdles the appendicular one. The ear bones count apart from the skull, as OpenStax counts them.",
    sources: [
      { name: "NCI SEER: the axial skeleton", url: "https://training.seer.cancer.gov/anatomy/skeletal/divisions/axial.html" },
      { name: "NCI SEER: the appendicular skeleton", url: "https://training.seer.cancer.gov/anatomy/skeletal/divisions/appendicular.html" },
      { name: "OpenStax: divisions of the skeletal system", url: "https://openstax.org/books/anatomy-and-physiology-2e/pages/7-1-divisions-of-the-skeletal-system" },
      { name: "OpenStax: the pectoral girdle", url: "https://openstax.org/books/anatomy-and-physiology-2e/pages/8-1-the-pectoral-girdle" },
      { name: "OpenStax: bones of the upper limb", url: "https://openstax.org/books/anatomy-and-physiology-2e/pages/8-2-bones-of-the-upper-limb" },
      { name: "OpenStax: the pelvic girdle and pelvis", url: "https://openstax.org/books/anatomy-and-physiology-2e/pages/8-3-the-pelvic-girdle-and-pelvis" },
      { name: "OpenStax: bones of the lower limb", url: "https://openstax.org/books/anatomy-and-physiology-2e/pages/8-4-bones-of-the-lower-limb" },
    ],
  } satisfies Real<Hierarchy>,
  "sankey-diagram": {
    copy: { caption: "How all 28 men of Shackleton's Endurance survived", source: ["Royal Geographical Society", "Shackleton's South"], suffix: " men" },
    data: {
      measure: "Men",
      nodes: ["Endurance crew", "Elephant Island", "James Caird", "Mountain crossing", "King Haakon Bay", "Safe"],
      hues: [3, 4, 2, 7, 1, 0],
      links: [
        { from: "Endurance crew", to: "Elephant Island", value: 22 },
        { from: "Endurance crew", to: "James Caird", value: 6 },
        { from: "James Caird", to: "Mountain crossing", value: 3 },
        { from: "James Caird", to: "King Haakon Bay", value: 3 },
        { from: "Elephant Island", to: "Safe", value: 22 },
        { from: "Mountain crossing", to: "Safe", value: 3 },
        { from: "King Haakon Bay", to: "Safe", value: 3 },
      ],
    },
    note: "Shackleton and five men sailed the James Caird to South Georgia, and three of them crossed its mountains to a whaling station. The 22 left on Elephant Island were rescued on 30 August 1916.",
    sources: [
      { name: "Royal Geographical Society: Endurance expedition timeline", url: "https://www.rgs.org/media/ev4lehtv/wseshackletonexpeditiontimeline.pdf" },
      { name: "Ernest Shackleton: South (1919), Project Gutenberg", url: "https://www.gutenberg.org/ebooks/5199" },
      { name: "Live Science: Shackleton's Antarctic survival story", url: "https://www.livescience.com/shackleton-endurance-expedition" },
      { name: "ExplorersWeb: Shackleton 1916, the rescue attempts", url: "https://explorersweb.com/Shackleton-1916-The-Rescue-Attempts-2016-06-14-50375" },
    ],
  } satisfies Real<Flows>,
  "advanced-sankey-diagram": {
    copy: { caption: "Sweden's energy in 2024, from source to use", source: ["Swedish Energy Agency", "Eurostat"], suffix: " TWh" },
    data: {
      measure: "Energy",
      // Top to bottom in each stage: the main flows cross as little as possible, and small sources sit between large ones so their names stay apart.
      nodes: [
        "Fossil fuels",
        "Waste and peat",
        "Biofuels",
        "Nuclear fuel",
        "Heat pumps",
        "Hydro",
        "Solar",
        "Wind",
        "Electricity imports",
        "Thermal plants",
        "Renewable power plants",
        "Fuels",
        "District heat",
        "Electricity",
        "Non-energy use",
        "Transport",
        "Industry",
        "Homes and services",
        "Energy sector use",
        "Electricity exports",
        "Losses",
      ],
      hues: [11, 6, 0, 8, 5, 3, 7, 4, 9, 5, 10, 2, 6, 1, 11, 2, 3, 1, 4, 9, "loss"],
      links: [
        { from: "Nuclear fuel", to: "Thermal plants", value: 141.7 },
        { from: "Hydro", to: "Renewable power plants", value: 64.5 },
        { from: "Wind", to: "Renewable power plants", value: 40.4 },
        { from: "Solar", to: "Renewable power plants", value: 4.1 },
        { from: "Biofuels", to: "Thermal plants", value: 52.5 },
        { from: "Biofuels", to: "Fuels", value: 82.4 },
        { from: "Fossil fuels", to: "Thermal plants", value: 3.9 },
        { from: "Fossil fuels", to: "Fuels", value: 104.2 },
        { from: "Fossil fuels", to: "Non-energy use", value: 25 },
        { from: "Fossil fuels", to: "Energy sector use", value: 15.6 },
        { from: "Fossil fuels", to: "Losses", value: 1.3 },
        { from: "Waste and peat", to: "Thermal plants", value: 10.4 },
        { from: "Waste and peat", to: "Fuels", value: 2.9 },
        { from: "Heat pumps", to: "Thermal plants", value: 5 },
        { from: "Electricity imports", to: "Electricity", value: 5.7 },
        { from: "Renewable power plants", to: "Electricity", value: 109 },
        { from: "Thermal plants", to: "Electricity", value: 62.9 },
        { from: "Thermal plants", to: "District heat", value: 53.8 },
        { from: "Thermal plants", to: "Losses", value: 96.8 },
        { from: "Electricity", to: "Industry", value: 44.3 },
        { from: "Electricity", to: "Homes and services", value: 69 },
        { from: "Electricity", to: "Transport", value: 4.7 },
        { from: "Electricity", to: "Electricity exports", value: 39.1 },
        { from: "Electricity", to: "Energy sector use", value: 6.9 },
        { from: "Electricity", to: "Losses", value: 13.6 },
        { from: "District heat", to: "Industry", value: 3.5 },
        { from: "District heat", to: "Homes and services", value: 42.5 },
        { from: "District heat", to: "Losses", value: 7.8 },
        { from: "Fuels", to: "Industry", value: 88.2 },
        { from: "Fuels", to: "Homes and services", value: 23.4 },
        { from: "Fuels", to: "Transport", value: 77.7 },
        { from: "Fuels", to: "Losses", value: 0.2 },
      ],
    },
    note: "Losses gather from every stage, as in the agency's own chart, and most are waste heat from nuclear plants. Oil refined for export and fuel for international transport are left out.",
    sources: [
      {
        name: "Swedish Energy Agency: an energy system in balance, 2024",
        url: "https://www.energimyndigheten.se/en/facts-and-figures/swedens-energy-system--an-overview/how-the-energy-system-works/an-energy-system-in-balance/",
      },
      { name: "Swedish Energy Agency: energy balance tables", url: "https://pxexternal.energimyndigheten.se/pxweb/en/Energimyndighetens_statistikdatabas/" },
      { name: "Eurostat: complete energy balances", url: "https://ec.europa.eu/eurostat/databrowser/view/nrg_bal_c/default/table" },
      {
        name: "Swedish Energy Agency: how the energy balance is made",
        url: "https://www.energimyndigheten.se/globalassets/statistik/officiell-statistik/statistikprodukter/arlig-energibalans/ovrigt/dokumentation-och-beskrivning-version-2019_1.pdf",
      },
    ],
  } satisfies Real<Flows>,
  "chord-diagram": {
    copy: { caption: "Electricity traded between Nordic countries, 2025", source: ["Statistics Sweden", "Statistics Norway"], suffix: " TWh" },
    data: {
      measure: "Electricity",
      nodes: ["Norway", "Sweden", "Denmark", "Finland"],
      hues: [2, 7, 5, 3],
      links: [
        { from: "Sweden", to: "Norway", value: 6.66 },
        { from: "Norway", to: "Sweden", value: 3.07 },
        { from: "Sweden", to: "Denmark", value: 11.11 },
        { from: "Denmark", to: "Sweden", value: 0.38 },
        { from: "Sweden", to: "Finland", value: 10.61 },
        { from: "Finland", to: "Sweden", value: 0.66 },
        { from: "Norway", to: "Denmark", value: 8.32 },
        { from: "Denmark", to: "Norway", value: 1.16 },
        { from: "Norway", to: "Finland", value: 0.28 },
        { from: "Finland", to: "Norway", value: 0.05 },
      ],
    },
    note: "Each flow nets the opposing flows on a border's lines every hour, as the statistics offices publish them. Denmark and Finland have no direct line.",
    sources: [
      { name: "Statistics Sweden: electricity to and from other countries", url: "https://www.statistikdatabasen.scb.se/goto/en/ssd/ElimpexpM" },
      { name: "Statistics Norway: external trade in electrical energy", url: "https://www.ssb.no/en/statbank/table/08801" },
      { name: "Statistics Finland: energy imports and exports by country", url: "https://pxdata.stat.fi/PxWeb/pxweb/en/StatFin/StatFin__ehk/statfin_ehk_pxt_13gn.px/" },
      {
        name: "Energinet: hourly settled exchange",
        url: "https://api.energidataservice.dk/dataset/ProductionConsumptionSettlement?start=2025-01-01T00:00&end=2026-01-01T00:00&columns=HourDK,PriceArea,ExchangeNO_MWh,ExchangeSE_MWh&limit=0",
      },
      {
        name: "Fraunhofer ISE Energy-Charts: cross-border physical flows",
        url: "https://api.energy-charts.info/cbpf?country=se&start=2025-01-01T00:00%2B01:00&end=2026-01-01T00:00%2B01:00",
      },
    ],
  } satisfies Real<Flows>,
  "calendar-heat-map": {
    copy: { caption: "US births per day, second half of 2003", source: ["CDC NCHS", "FiveThirtyEight"], xAxis: "Week, from 30 June 2003", suffix: " births" },
    data: {
      start: "2003-06-30",
      values: [
        12072, 13682, 13577, 13247, 9364, 8209, 7789, 12407, 13626, 13286, 13381, 12878, 8776, 7867, 12068, 13434, 13224, 13444, 13013, 8787, 7954, 12241,
        13522, 13312, 13355, 12825, 8862, 7740, 12262, 13562, 13295, 13237, 13001, 8740, 7702, 12031, 13437, 13123, 13315, 13145, 9109, 7852, 12053, 13698,
        12955, 13152, 13011, 9189, 8018, 12243, 13561, 13196, 13339, 13222, 9071, 7858, 12411, 13723, 13594, 13839, 13547, 9225, 7743, 8059, 12389, 14119,
        13870, 13616, 9257, 8064, 12504, 13615, 13908, 12932, 13621, 9444, 8415, 12846, 14145, 13686, 13781, 13325, 9522, 8383, 12766, 14036, 13578, 13651,
        13600, 9039, 8060, 12291, 13122, 13138, 13383, 13013, 8876, 7653, 11912, 13241, 13237, 13047, 13058, 8620, 7713, 11272, 12995, 12690, 12499, 12404,
        8432, 7454, 11817, 13032, 12780, 12568, 12325, 8444, 7696, 11745, 13173, 12705, 12359, 10767, 8342, 7568, 12200, 13060, 12761, 12564, 12291, 8575,
        7341, 11890, 12917, 12463, 12206, 12219, 8163, 7375, 11723, 12994, 12658, 12710, 12770, 8473, 7249, 12803, 13399, 11767, 7224, 9271, 7913, 7205,
        11973, 13122, 12884, 12372, 11901, 8132, 7241, 11496, 12699, 12470, 12242, 12237, 8150, 7337, 12064, 13350, 13106, 13594, 13434, 8795, 7547, 12967,
        12598, 9096, 6628, 10218, 8646, 7645,
      ],
    },
    note: "Weekends dip every week and holidays dip further, down to 6,628 on Christmas Day. Social Security's own count runs about 2% higher, with the same dips.",
    sources: [
      { name: "FiveThirtyEight: US births data, from the CDC and Social Security", url: "https://github.com/fivethirtyeight/data/tree/master/births" },
      { name: "CDC NCHS: Births, final data for 2003", url: "https://www.cdc.gov/nchs/data/nvsr/nvsr54/nvsr54_02.pdf" },
    ],
  } satisfies Real<Daily>,
  "correlation-matrix": {
    copy: { caption: "How Palmer penguin measurements move together", source: ["Palmer Station LTER", "The R Journal"], category: "Measure" },
    data: {
      measures: ["Bill length (mm)", "Bill depth (mm)", "Flipper length (mm)", "Body mass (g)"],
      records: 342,
      matrix: [
        [1, -0.24, 0.66, 0.6],
        [-0.24, 1, -0.58, -0.47],
        [0.66, -0.58, 1, 0.87],
        [0.6, -0.47, 0.87, 1],
      ],
    },
    note: "Each value is a Pearson correlation over 342 adult penguins measured from 2007 to 2009. Bill length and depth move apart over all the birds, yet together within each species.",
    sources: [
      {
        name: "Palmer Station LTER: Adélie penguin measurements",
        url: "https://cn.dataone.org/cn/v2/resolve/https%3A%2F%2Fpasta.lternet.edu%2Fpackage%2Fdata%2Feml%2Fknb-lter-pal%2F219%2F5%2F002f3893385f710df69eeebe893144ff",
      },
      {
        name: "Palmer Station LTER: Gentoo penguin measurements",
        url: "https://cn.dataone.org/cn/v2/resolve/https%3A%2F%2Fpasta.lternet.edu%2Fpackage%2Fdata%2Feml%2Fknb-lter-pal%2F220%2F7%2Fe03b43c924f226486f2f0ab6709d2381",
      },
      {
        name: "Palmer Station LTER: Chinstrap penguin measurements",
        url: "https://cn.dataone.org/cn/v2/resolve/https%3A%2F%2Fpasta.lternet.edu%2Fpackage%2Fdata%2Feml%2Fknb-lter-pal%2F221%2F8%2Ffe853aa8f7a59aa84cdd3197619ef462",
      },
      { name: "palmerpenguins: the data as one table", url: "https://raw.githubusercontent.com/allisonhorst/palmerpenguins/main/inst/extdata/penguins.csv" },
      { name: "The R Journal: Horst, Hill and Gorman (2022)", url: "https://journal.r-project.org/articles/RJ-2022-020/" },
    ],
  } satisfies Real<Correlations>,
  "confusion-matrix": {
    copy: { caption: "Punxsutawney Phil's forecasts against the weather", source: ["NOAA NCEI", "groundhog-day.com"], xAxis: "Phil's forecast", yAxis: "What the weather did" },
    data: {
      classes: ["Early spring", "More winter"],
      years: [
        { year: 2016, call: "Early spring", outcome: "Early spring" },
        { year: 2017, call: "More winter", outcome: "Early spring" },
        { year: 2018, call: "More winter", outcome: "Early spring" },
        { year: 2019, call: "Early spring", outcome: "More winter" },
        { year: 2020, call: "Early spring", outcome: "Early spring" },
        { year: 2021, call: "More winter", outcome: "Early spring" },
        { year: 2022, call: "More winter", outcome: "Early spring" },
        { year: 2023, call: "More winter", outcome: "Early spring" },
        { year: 2024, call: "Early spring", outcome: "Early spring" },
        { year: 2025, call: "More winter", outcome: "Early spring" },
      ],
    },
    note: "NOAA grades each Groundhog Day forecast against US temperatures in February and March. A wrong call for more winter means spring came early.",
    sources: [
      { name: "NOAA NCEI: Punxsutawney Phil's six-week prediction", url: "https://www.ncei.noaa.gov/news/what-will-punxsutawney-phils-six-week-weather-prediction-be" },
      { name: "groundhog-day.com: Phil's predictions", url: "https://groundhog-day.com/groundhogs/punxsutawney-phil/predictions" },
      { name: "NOAA: Grading the groundhogs", url: "https://www.noaa.gov/heritage/stories/grading-groundhogs" },
      {
        name: "NOAA NCEI: Climate at a Glance, US February temperatures",
        url: "https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/national/time-series/110/tavg/1/2/1895-2026/data.json",
      },
    ],
  } satisfies Real<Forecasts>,
  "vertical-sankey": {
    copy: { caption: "Where the sunlight reaching Earth goes", source: ["NASA CERES", "IPCC"], suffix: " W/m²" },
    data: {
      measure: "Sunlight",
      nodes: ["Incoming sunlight", "Reflected", "Absorbed", "Clouds and air", "Earth", "Atmosphere", "Surface"],
      hues: [7, 9, 2, 11, 4, 5, 0],
      links: [
        { from: "Incoming sunlight", to: "Reflected", value: 99.9 },
        { from: "Incoming sunlight", to: "Absorbed", value: 240.4 },
        { from: "Reflected", to: "Clouds and air", value: 77 },
        { from: "Reflected", to: "Earth", value: 22.9 },
        { from: "Absorbed", to: "Atmosphere", value: 77.1 },
        { from: "Absorbed", to: "Surface", value: 163.3 },
      ],
    },
    note: "Flows are yearly averages over the whole globe, in watts per square meter. About 340 W/m² of sunlight reaches the top of the atmosphere. Land and sea reflect the part named Earth.",
    sources: [
      { name: "NASA CERES: Earth's energy budget poster", url: "https://ceres.larc.nasa.gov/images/Earth-Energy-Budget-Poster.jpg" },
      { name: "Trenberth, Fasullo and Kiehl (2009): Earth's global energy budget", url: "https://www.cgd.ucar.edu/cas/Trenberth/trenberth.papers/TFK_bams09.pdf" },
      { name: "IPCC AR6 WG1: chapter 7", url: "https://www.ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_Chapter07.pdf" },
      { name: "NASA Earth Observatory: climate and Earth's energy budget", url: "https://science.nasa.gov/earth/earth-observatory/climate-and-earths-energy-budget/" },
    ],
  } satisfies Real<Flows>,
  "org-chart": {
    copy: { caption: "Where cats and dogs sit on the carnivore family tree", source: ["ITIS", "NCBI Taxonomy"], category: "Group" },
    data: {
      nodes: [
        { id: "carnivora", label: "Carnivora", x: 50, y: 84, hue: 1 },
        { id: "feliformia", label: "Cat-like (Feliformia)", x: 25, y: 50, parent: "carnivora", hue: 2 },
        { id: "caniformia", label: "Dog-like (Caniformia)", x: 75, y: 50, parent: "carnivora", hue: 3 },
        { id: "felidae", label: "Cats (Felidae)", x: 12, y: 16, parent: "feliformia", hue: 2 },
        { id: "hyaenidae", label: "Hyenas (Hyaenidae)", x: 37, y: 16, parent: "feliformia", hue: 2 },
        { id: "canidae", label: "Dogs (Canidae)", x: 63, y: 16, parent: "caniformia", hue: 3 },
        { id: "ursidae", label: "Bears (Ursidae)", x: 88, y: 16, parent: "caniformia", hue: 3 },
      ],
    },
    note: "Hyenas look like dogs but belong with the cats. Bears belong with the dogs.",
    sources: [
      { name: "ITIS: the hierarchy above hyenas", url: "https://www.itis.gov/ITISWebService/jsonservice/getHierarchyUpFromTSN?tsn=621756" },
      { name: "NCBI Taxonomy: lineages of the four families", url: "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=taxonomy&id=9681,9676,9608,9632,379583,379584" },
      { name: "Mammal Diversity Database v2.5", url: "https://raw.githubusercontent.com/mammaldiversity/mammaldiversity.github.io/master/assets/data/mdd.csv" },
    ],
  } satisfies Real<Tree>,
  "risk-matrix": {
    copy: { caption: "Planetary protection rules by target and mission", source: ["COSPAR", "NASA OSMA"], xAxis: "Mission type", yAxis: "Target" },
    data: {
      rows: ["Mars", "Venus and the Moon", "Heated asteroids"],
      columns: ["Flyby or orbiter", "Lander or probe", "Sample return"],
      levels: ["None", "Light", "Medium", "Strict"],
      cells: [
        { row: "Mars", column: "Flyby or orbiter", category: "III", level: "Medium", rule: "Built in a cleanroom, on a path that avoids hitting Mars.", example: "Mars Reconnaissance Orbiter" },
        { row: "Mars", column: "Lander or probe", category: "IV", level: "Strict", rule: "Spores on the lander are counted and capped. Subtypes run from IVa to IVc.", example: "Curiosity rover (IVa)" },
        {
          row: "Mars",
          column: "Sample return",
          category: "V restricted",
          level: "Strict",
          rule: "Samples stay sealed, and the capsule must not crash on return.",
          example: "None has flown yet. Perseverance's samples fall under it.",
        },
        { row: "Venus and the Moon", column: "Flyby or orbiter", category: "II", level: "Light", rule: "Documents only, such as a short plan and any impact report." },
        { row: "Venus and the Moon", column: "Lander or probe", category: "II", level: "Light", rule: "Documents only. Moon landers are IIa, or IIb near the poles." },
        { row: "Venus and the Moon", column: "Sample return", category: "V unrestricted", level: "Light", rule: "Rules cover the outbound trip only." },
        { row: "Heated asteroids", column: "Flyby or orbiter", category: "I", level: "None", rule: "No planetary protection rules." },
        { row: "Heated asteroids", column: "Lander or probe", category: "I", level: "None", rule: "No planetary protection rules." },
        { row: "Heated asteroids", column: "Sample return", category: "V unrestricted", level: "None", rule: "Rules cover the outbound trip only.", example: "Hayabusa, from asteroid Itokawa" },
      ],
    },
    note: "Categories follow COSPAR's 2026 policy. Heated asteroids were warmed but never melted into layers, as Itokawa was.",
    sources: [
      { name: "COSPAR: Policy on Planetary Protection, 2026", url: "https://cosparhq.cnes.fr/assets/uploads/2026/01/SRT_224_Editorial_PPP-Nov-2025.pdf" },
      { name: "NASA OSMA: planetary protection", url: "https://sma.nasa.gov/sma-disciplines/planetary-protection" },
      { name: "JPL: planetary protection missions", url: "https://planetaryprotection.jpl.nasa.gov/missions" },
      { name: "Nakamura et al. (2011), Science: Itokawa dust particles", url: "https://pubmed.ncbi.nlm.nih.gov/21868667/" },
    ],
  } satisfies Real<Categories>,
} satisfies Record<string, Real>;
