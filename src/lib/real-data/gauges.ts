import type { Real } from "@/lib/real-data/types";

/*
 * Real data for the Gauges & KPI demos drawn by the gauge, LED, bullet and spark builders, keyed by slug. Every number
 * and source comes from `docs/real-world-data/relationship-gauges-interactive.md`, where the notes explain each
 * choice. The clock and the compass load with the creative builders, so their data is in `gauges-creative.ts`.
 */

/**
 * A band's colour: a theme palette position, a status tone, or "rest" for the part of the scale no one has reached,
 * drawn faint.
 */
export type Tone = number | "gain" | "warn" | "loss" | "rest";

/** One stretch of a gauge's scale, with what it means. */
interface Band {
  min: number;
  max: number;
  label: string;
  tone: Tone;
}

/** One value on a scale, the bands that give it meaning, and a target where the data has one. */
interface Dial {
  /** A palette position for the bar, fill or pointer that shows the value. */
  hue?: number;
  /** What the scale measures, for tooltips and the data summary. */
  measure: string;
  lowerLimit: number;
  upperLimit: number;
  value: number;
  /** What the value is, such as the record holder and the date. */
  label: string;
  bands: readonly Band[];
  target?: { value: number; label: string };
}

/** Gauges that show one value, keyed by slug. */
export const GAUGE_DIALS: Readonly<Record<string, Real<Dial>>> = {
  "angular-gauge": {
    copy: { caption: "Fastest object ever built: 192.2 km/s", source: ["NASA", "Guinness World Records"], suffix: " km/s" },
    data: {
      measure: "Speed relative to the Sun",
      lowerLimit: 0,
      upperLimit: 200,
      value: 192.2,
      label: "Parker Solar Probe, 24 December 2024",
      bands: [
        { min: 0, max: 68.6, label: "Up to the Helios 2 record (1976)", tone: 3 },
        { min: 68.6, max: 192.2, label: "Parker's rising records (2018 to 2024)", tone: 2 },
        { min: 192.2, max: 200, label: "Faster than any spacecraft so far", tone: "rest" },
      ],
    },
    note: "The speed is measured relative to the Sun, at the probe's closest pass. Helios 2 held the record at 68.6 km/s from 1976 until 2018.",
    sources: [
      { name: "Johns Hopkins APL: Parker's closest approach", url: "https://www.jhuapl.edu/news/news-releases/241227-parker-closest-approach" },
      { name: "Guinness World Records: closest approach to the Sun", url: "https://www.guinnessworldrecords.com/world-records/sun-closest-approach-by-spacecraft" },
      {
        name: "NASA: Parker makes history with its closest pass",
        url: "https://science.nasa.gov/missions/parker-solar-probe/nasas-parker-solar-probe-makes-history-with-closest-pass-to-sun/",
      },
      {
        name: "Guinness World Records: Parker breaks the speed record, 2018",
        url: "https://www.guinnessworldrecords.com/news/2018/10/nasa-probe-breaks-speed-records-as-it-tops-150-000-mph-on-way-to-the-sun-546192/",
      },
      { name: "NASA: Parker becomes the fastest spacecraft", url: "https://science.nasa.gov/blogs/parker-solar-probe/2018/10/29/parker-solar-probe-becomes-fastest-ever-spacecraft" },
    ],
  },
  "linear-gauge": {
    copy: { caption: "A young godwit flew 13,560 km without stopping", source: ["Guinness World Records", "BirdLife Australia"], suffix: " km" },
    data: {
      measure: "Non-stop flight distance",
      lowerLimit: 0,
      upperLimit: 15000,
      value: 13560,
      label: "Bar-tailed godwit 234684, October 2022",
      bands: [
        { min: 0, max: 11680, label: "Up to the 2007 record (E7)", tone: 4 },
        { min: 11680, max: 13560, label: "Beyond the 2007 record", tone: 0 },
        { min: 13560, max: 15000, label: "Longer than any tracked flight", tone: "rest" },
      ],
    },
    note: "The five-month-old bird flew from Alaska to Tasmania in 11 days. A godwit called E7 set a record in 2007 with a flight of 11,680 km.",
    sources: [
      { name: "Guinness World Records: longest non-stop migration by a bird", url: "https://www.guinnessworldrecords.com/world-records/86385-longest-non-stop-migration-by-a-bird" },
      { name: "BirdLife Australia: Move over E7", url: "https://birdlife.org.au/media/move-over-e7/" },
      { name: "Gill et al. 2009: flights of bar-tailed godwits (PubMed)", url: "https://pubmed.ncbi.nlm.nih.gov/18974033/" },
      { name: "Pūkorokoro Miranda Shorebird Centre: E7", url: "https://shorebirds.org.nz/news-2/e7-a-godwit-on-a-mission" },
      {
        name: "Guinness World Records: the bird that flew from Alaska to Australia",
        url: "https://www.guinnessworldrecords.com/news/2023/1/the-record-breaking-bird-that-flew-from-alaska-to-australia-731576",
      },
      { name: "National Geographic: the longest migration", url: "https://www.nationalgeographic.com/animals/article/alaska-bird-longest-mirgation" },
    ],
  },
  thermometer: {
    copy: { caption: "Life still grows at 122 °C", source: ["JAMSTEC", "BioNumbers"], suffix: " °C" },
    data: {
      hue: 2,
      measure: "Temperature",
      lowerLimit: 0,
      upperLimit: 130,
      value: 122,
      label: "Methanopyrus kandleri, strain 116",
      bands: [],
    },
    note: "This microbe from a deep-sea vent grows at 122 °C only under high pressure. At normal pressure its limit is 116 °C.",
    sources: [
      { name: "JAMSTEC: life at 122 °C", url: "https://www.jamstec.go.jp/e/about/press_release/20080729/index.html" },
      { name: "BioNumbers: the highest temperature for life", url: "https://bionumbers.hms.harvard.edu/bionumber.aspx?id=109974" },
      { name: "Scientific American: the heat limits of life", url: "https://www.scientificamerican.com/article/extremophile-fire-amoeba-pushes-the-boundaries-of-complex-life/" },
    ],
  },
  "bullet-graph": {
    copy: { caption: "Land protected worldwide: 18.7% of 30% goal", source: ["Protected Planet", "CBD"], suffix: "%" },
    data: {
      hue: 0,
      measure: "Share of land and inland water protected",
      lowerLimit: 0,
      upperLimit: 40,
      value: 18.7,
      label: "Protected in December 2026",
      bands: [
        { min: 0, max: 17, label: "Below the 2020 Aichi target", tone: "warn" },
        { min: 17, max: 30, label: "Aichi target met, short of 30 by 30", tone: 11 },
        { min: 30, max: 40, label: "30 by 30 goal reached", tone: "gain" },
      ],
      target: { value: 30, label: "30 by 30 goal" },
    },
    note: "The share counts protected areas and other conserved areas, as both targets do. The Aichi target asked for 17% of land by 2020.",
    sources: [
      { name: "Protected Planet: global coverage", url: "https://www.protectedplanet.net/en" },
      { name: "Anadolu Agency: can the world protect 30% by 2030?", url: "https://aa.com.tr/en/features/explainer-can-the-world-still-protect-30-of-the-planet-by-2030/4093692" },
      { name: "CBD: Aichi Target 11", url: "https://www.cbd.int/aichi-targets/target/11" },
      { name: "CBD: Kunming-Montreal Target 3", url: "https://www.cbd.int/gbf/targets/3" },
    ],
  },
  "vertical-bullet": {
    copy: { caption: "Ocean protected worldwide: 10% of 30% goal", source: ["Protected Planet", "IUCN"], suffix: "%" },
    data: {
      hue: 3,
      measure: "Share of ocean protected",
      lowerLimit: 0,
      upperLimit: 40,
      value: 10,
      label: "Protected in December 2026",
      bands: [
        { min: 0, max: 10, label: "Below the 2020 Aichi target", tone: "warn" },
        { min: 10, max: 30, label: "Aichi target met, short of 30 by 30", tone: 11 },
        { min: 30, max: 40, label: "30 by 30 goal reached", tone: "gain" },
      ],
      target: { value: 30, label: "30 by 30 goal" },
    },
    note: "The ocean reached the old 2020 goal of 10% in 2026, six years late. The share counts protected areas and other conserved areas.",
    sources: [
      { name: "Protected Planet: global coverage", url: "https://www.protectedplanet.net/en" },
      { name: "IUCN: 10% of the ocean now protected", url: "https://iucn.org/story/202604/world-reaches-milestone-nature-10-ocean-now-officially-protected" },
      { name: "CBD: Aichi Target 11", url: "https://www.cbd.int/aichi-targets/target/11" },
      { name: "CBD: Kunming-Montreal Target 3", url: "https://www.cbd.int/gbf/targets/3" },
    ],
  },
  "horizontal-led": {
    copy: { caption: "May 2024 storm hit Kp 9, the top of the scale", source: ["GFZ Potsdam", "NOAA SWPC"] },
    data: {
      measure: "Planetary Kp index",
      lowerLimit: 0,
      upperLimit: 9,
      value: 9,
      label: "Peak of the storm, 11 May 2024",
      bands: [
        { min: 0, max: 5, label: "Quiet to unsettled, no storm", tone: "gain" },
        { min: 5, max: 8, label: "Minor to strong storm (G1 to G3)", tone: "warn" },
        { min: 8, max: 9, label: "Severe to extreme storm (G4 and G5)", tone: "loss" },
      ],
    },
    note: "Kp reached 9 on 11 May 2024 in universal time, the evening of 10 May in the Americas. It last did so in October 2003.",
    sources: [
      { name: "GFZ Potsdam: definitive Kp values", url: "https://kp.gfz.de/app/json/?start=2024-05-10T00:00:00Z&end=2024-05-11T23:59:59Z&index=Kp" },
      { name: "NOAA SWPC: G5 conditions observed", url: "https://www.spaceweather.gov/news/g5-conditions-observed" },
      { name: "NOAA SWPC: space weather scales", url: "https://www.spaceweather.gov/noaa-scales-explanation" },
      { name: "Royal Observatory of Belgium: an extremely severe storm", url: "https://sidc.be/article/extremely-severe-geomagnetic-storm" },
    ],
  },
  "vertical-led": {
    copy: { caption: "World's highest tides: 16.3 m at Burntcoat Head", source: ["Canadian Hydrographic Service", "Guinness World Records"], suffix: " m" },
    data: {
      measure: "Tidal range",
      lowerLimit: 0,
      upperLimit: 18,
      value: 16.3,
      label: "Burntcoat Head, largest range recorded",
      bands: [
        { min: 0, max: 14.5, label: "Up to the mean spring range", tone: 3 },
        { min: 14.5, max: 16.3, label: "Up to the largest range recorded", tone: 4 },
        { min: 16.3, max: 18, label: "Above any recorded range", tone: "rest" },
      ],
    },
    note: "Burntcoat Head is on the Bay of Fundy, in Nova Scotia. Its mean spring range of 14.5 m is also the greatest in the world.",
    sources: [
      { name: "Canadian Hydrographic Service: about tides and currents", url: "https://tides.gc.ca/en/about-tides-and-currents" },
      { name: "Burntcoat Head Park: about the park", url: "https://www.burntcoatheadpark.ca/about-us/" },
      { name: "Guinness World Records: highest tide", url: "https://www.guinnessworldrecords.com/world-records/73813-highest-tide-average" },
    ],
  },
};

interface Needle {
  value: number;
  name: string;
  date: string;
}

/** Two values on one dial: the first gets the thick needle, the second the thin one. */
interface Needles extends Omit<Dial, "value" | "label" | "target"> {
  needles: readonly [Needle, Needle];
}

/** Rings that each fill a share of the same maximum, in colours from the first to the last. */
interface Rings {
  measure: string;
  rings: readonly { label: string; value: number; hue: number; detail: string }[];
  /** What each ring's detail is, for the data summary. */
  detailHead: string;
}

/** One value per period, for a word-sized chart. */
interface Trend {
  measure: string;
  labels: readonly string[];
  values: readonly number[];
}

/** One result per period: a win for the side the chart follows, a loss, or none, where no contest took place. */
interface Results {
  labels: readonly string[];
  outcomes: readonly ("W" | "L" | null)[];
  /** How the data summary words each outcome. */
  words: { W: string; L: string; none: string };
}

/** Datasets with shapes of their own, one demo each, read by their builders by slug. */
export const GAUGE_SHAPES = {
  "multi-needle-gauge": {
    copy: { caption: "Land speed record: first past the speed of sound", source: ["FIA", "Guinness World Records"], suffix: " km/h" },
    data: {
      measure: "Speed",
      lowerLimit: 0,
      upperLimit: 1400,
      bands: [
        { min: 0, max: 1019.47, label: "Up to Thrust2's record (1983)", tone: 3 },
        { min: 1019.47, max: 1227.985, label: "Thrust SSC's gain (1997)", tone: 2 },
        { min: 1227.985, max: 1400, label: "Not yet reached", tone: "rest" },
      ],
      needles: [
        { value: 1227.985, name: "Thrust SSC", date: "15 October 1997" },
        { value: 1019.47, name: "Thrust2", date: "4 October 1983" },
      ],
    },
    note: "Each record is the average of two runs in opposite directions over a measured mile. Thrust SSC reached Mach 1.016.",
    sources: [
      { name: "FIA: world land speed records", url: "https://api.fia.com/fia-world-land-speed-records" },
      { name: "Guinness World Records: land speed, fastest car", url: "https://www.guinnessworldrecords.com/world-records/land-speed-%28fastest-car%29" },
      { name: "Guinness World Records: Andy Green's record", url: "https://www.guinnessworldrecords.com/records/hall-of-fame/andy-green-fastest-car-land-speed-record.html" },
    ],
  } satisfies Real<Needles>,
  "radial-bar": {
    copy: { caption: "Daylight on the longest day, 21 June 2026", source: ["US Naval Observatory", "timeanddate.com"], category: "City", suffix: "%" },
    data: {
      measure: "Share of 24 hours with the Sun up",
      rings: [
        { label: "Tromsø", value: 100, hue: 3, detail: "24 h" },
        { label: "Reykjavík", value: 88.1, hue: 4, detail: "21 h 8 min" },
        { label: "London", value: 69.3, hue: 0, detail: "16 h 38 min" },
        { label: "Cairo", value: 58.7, hue: 7, detail: "14 h 5 min" },
        { label: "Singapore", value: 50.8, hue: 2, detail: "12 h 12 min" },
      ],
      detailHead: "Daylight",
    },
    note: "Each ring is the day's length as a share of 24 hours. In Tromsø, far north of the Arctic Circle, the Sun does not set at all.",
    sources: [
      { name: "US Naval Observatory: sun rise and set times", url: "https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=51.5074,-0.1278&tz=1" },
      { name: "timeanddate.com: London, June 2026", url: "https://www.timeanddate.com/sun/uk/london?month=6&year=2026" },
      { name: "timeanddate.com: Reykjavík, June 2026", url: "https://www.timeanddate.com/sun/iceland/reykjavik?month=6&year=2026" },
      { name: "timeanddate.com: Cairo, June 2026", url: "https://www.timeanddate.com/sun/egypt/cairo?month=6&year=2026" },
      { name: "timeanddate.com: Singapore, June 2026", url: "https://www.timeanddate.com/sun/singapore/singapore?month=6&year=2026" },
      { name: "timeanddate.com: Tromsø, June 2026", url: "https://www.timeanddate.com/sun/norway/tromso?month=6&year=2026" },
    ],
  } satisfies Real<Rings>,
  sparkline: {
    copy: { caption: "Iberian lynx: from 1,111 to 2,663 in five years", source: ["MITECO", "Ecoticias"], category: "Year" },
    data: {
      measure: "Lynx counted in the wild",
      labels: ["2020", "2021", "2022", "2023", "2024", "2025"],
      values: [1111, 1365, 1668, 2021, 2401, 2663],
    },
    note: "One census covers Spain and Portugal each year. It counts adults, young and cubs.",
    sources: [
      {
        name: "MITECO: 2,663 lynx in 2025",
        url: "https://www.miteco.gob.es/es/prensa/ultimas-noticias/2026/junio/la-poblacion-de-lince-iberico-alcanzo-los-2-663-ejemplares-en-20.html",
      },
      { name: "MITECO: 2025 census report", url: "https://www.miteco.gob.es/content/dam/miteco/es/prensa/junio-2026/Informe%20censo%20lince%202025_para%20web.pdf" },
      {
        name: "MITECO: more than 2,000 lynx in 2023",
        url: "https://www.miteco.gob.es/es/prensa/ultimas-noticias/2024/mayo/la-poblacion-de-lince-iberico-supero-los-2-000-ejemplares-en-202.html",
      },
      {
        name: "MITECO: more than a thousand lynx in 2020",
        url: "https://www.miteco.gob.es/es/prensa/210528lapoblaciondelincesibericossuperaunmillardeejemplaresen2020_tcm30-526816.pdf",
      },
      {
        name: "Spanish Government press office: the 2021 census",
        url: "https://www.lamoncloa.gob.es/serviciosdeprensa/notasprensa/transicion-ecologica/paginas/2022/170622-linceiberico.aspx",
      },
      {
        name: "Fundación Biodiversidad: 1,668 lynx in 2022",
        url: "https://fundacion-biodiversidad.es/en/notas_de_prensa_mite/the-population-of-iberian-lynxes-reaches-its-all-time-high-1668-specimens/",
      },
      { name: "Ecoticias: how many Iberian lynx are left", url: "https://www.ecoticias.com/naturaleza/lince-iberico-cuantos-quedan-donde-vive" },
    ],
  } satisfies Real<Trend>,
  "spark-column": {
    copy: { caption: "Orbital launches per year nearly quadrupled", source: ["Jonathan McDowell", "Gunter's Space Page"], category: "Year" },
    data: {
      measure: "Orbital launch attempts",
      labels: ["2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"],
      values: [92, 87, 85, 90, 114, 102, 114, 146, 186, 223, 262, 329],
    },
    note: "Every attempt to reach orbit counts, failures included. The count rose from 85 in 2016 to 329 in 2025.",
    sources: [
      { name: "Jonathan McDowell: orbital launch statistics", url: "https://planet4589.org/space/stats/launches.html" },
      { name: "Jonathan McDowell: launch attempts by year", url: "https://planet4589.org/space/stats/out/tab1a.txt" },
      { name: "Gunter's Space Page: orbital launches of 2014", url: "https://space.skyrocket.de/doc_chr/lau2014.htm" },
      { name: "Gunter's Space Page: orbital launches of 2025", url: "https://space.skyrocket.de/doc_chr/lau2025.htm" },
    ],
  } satisfies Real<Trend>,
  "win-loss": {
    copy: { caption: "Cambridge in the Boat Race: 9 wins in 14 races", source: ["The Boat Race", "World Rowing"], category: "Year" },
    data: {
      labels: ["2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"],
      outcomes: ["W", "L", "L", "L", "W", "L", "W", "W", null, "W", "L", "W", "W", "W", "W"],
      words: { W: "Cambridge won", L: "Oxford won", none: "No race" },
    },
    note: "Marks above the line are Cambridge wins, and marks below are Oxford wins. There was no race in 2020.",
    sources: [
      { name: "The Boat Race: men's results", url: "https://www.theboatrace.org/results/the-mens-boat-race" },
      { name: "Thames history: the Boat Race", url: "https://thames.me.uk/s00231r.htm" },
      { name: "Sky Sports: Cambridge win for the first time since 2012", url: "https://skysports.com/more-sports/news/29877/10220305/cambridge-win-boat-race-for-first-time-since-2012" },
      { name: "World Rowing: the 2017 Boat Race", url: "https://worldrowing.com/2017/04/04/tides-treachery-crab-and-record-time-british-boat-race/" },
      { name: "World Rowing: the 2022 Boat Races", url: "https://worldrowing.com/2022/04/04/honours-shared-at-the-2022-boat-races/" },
      { name: "World Rowing: the 2026 Boat Races", url: "https://worldrowing.com/2026/04/06/oxford-women-prevent-cambridge-clean-sweep-of-boat-races-2026/" },
      { name: "University of Cambridge: seventh win in eight years", url: "https://www.cam.ac.uk/news/cambridge-mens-blue-boat-wins-seventh-boat-race-in-eight-years" },
    ],
  } satisfies Real<Results>,
} satisfies Record<string, Real>;
