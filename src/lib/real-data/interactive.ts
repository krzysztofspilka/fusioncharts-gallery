import type { Real, RealData } from "@/lib/real-data/types";

/*
 * Real data for the Interactive demos, keyed by slug. Every number and source comes from
 * `docs/real-world-data/relationship-gauges-interactive.md`, where the notes explain each choice.
 */

/**
 * The draggable charts: the first series is the measured one, fixed in place, and the last starts on the same values
 * or beyond them, for users to drag.
 */
export const INTERACTIVE = {
  "drag-column": {
    copy: { caption: "ESA's 2026 budget for five domains: try your own split", source: ["ESA", "Payload"], xAxis: "Domain", yAxis: "Budget", prefix: "€", suffix: "M" },
    data: {
      kind: "categorical",
      categories: ["Earth observation", "Navigation", "Exploration", "Space transport", "Science"],
      series: [
        { name: "ESA budget", values: [2439, 1207, 818, 698, 692] },
        { name: "Your plan", values: [2439, 1207, 818, 698, 692] },
      ],
    },
    note: "These five domains make up 71% of ESA's €8.26 billion budget for 2026. Connectivity is left out, because ESA's own figures for it disagree.",
    sources: [
      { name: "ESA: funding and the 2026 budget by domain", url: "https://www.esa.int/articles/news-media/news/funding" },
      { name: "ESA: Director General's 2026 press briefing slides", url: "https://www.key4biz.it/wp-content/uploads/2026/01/DGAnnualPressBriefing2026_slides.pdf" },
      { name: "Payload: ESA outlines a busy year ahead", url: "https://payloadspace.com/esa-outlines-a-busy-year-ahead" },
      { name: "Media INAF: ESA's programme for 2026", url: "https://www.media.inaf.it/2026/01/08/programma-esa-2026/" },
      {
        name: "RTBF: up to 65 satellites and missions in 2026",
        url: "https://www.rtbf.be/article/espace-l-agence-spatiale-europeenne-prevoit-de-lancer-jusqu-a-65-satellites-et-missions-en-2026-11658522",
      },
    ],
  },
  "drag-line": {
    copy: {
      caption: "Wind and solar more than tripled their share of power",
      source: ["Ember", "IRENA"],
      xAxis: "Year",
      yAxis: "Share of world electricity",
      suffix: "%",
      range: { min: 0, max: 20, steps: 4 },
    },
    data: {
      kind: "categorical",
      categories: ["2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024"],
      series: [
        { name: "Wind and solar", values: [4.5, 5.2, 6.2, 7, 7.9, 9.2, 10.3, 11.9, 13.5, 15.1] },
        { name: "Your path", values: [4.5, 5.2, 6.2, 7, 7.9, 9.2, 10.3, 11.9, 13.5, 15.1] },
      ],
    },
    note: "Each value is wind and solar power as a share of all the electricity made in the world. IRENA's figures agree within 0.3 points every year.",
    sources: [
      { name: "Ember: yearly electricity data", url: "https://ember-energy.org/data/yearly-electricity-data/" },
      { name: "Ember: world generation by source, CSV", url: "https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv" },
      { name: "IRENA: renewable energy statistics 2026", url: "https://pxweb.irena.org/api/v1/en/IRENASTAT/Power%20Capacity%20and%20Generation/Region_ELECSTAT_2026_H2_PX.px" },
      { name: "Energy Institute: Statistical Review of World Energy", url: "https://www.energyinst.org/statistical-review/resources-and-data-downloads" },
    ],
  },
  "drag-area": {
    copy: {
      caption: "Mapping the seafloor: the road to 2030",
      source: ["Seabed 2030", "NOAA"],
      xAxis: "Year",
      yAxis: "Seafloor mapped",
      suffix: "%",
      range: { min: 0, max: 100, steps: 5 },
    },
    data: {
      kind: "categorical",
      categories: ["2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026", "2027", "2028", "2029", "2030"],
      series: [
        { name: "Mapped", values: [15, 19, 20.6, 23.4, 24.9, 26.1, 27.3, 28.7, null, null, null, null] },
        { name: "Even path to 2030", values: [null, null, null, null, null, null, null, 28.7, 46.5, 64.4, 82.2, 100] },
      ],
    },
    note: "Each year shows the share the Seabed 2030 project announced. The path is worked out: four equal steps from 28.7% to a complete map in 2030.",
    sources: [
      { name: "Maritime Executive: mapped area of ocean floor doubles, 2019", url: "https://maritime-executive.com/article/mapped-area-of-ocean-floor-doubles" },
      { name: "Niyazi et al. (2025), Frontiers in Marine Science", url: "https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2025.1543885/full" },
      { name: "Engadget: a fifth of the ocean floor mapped, 2020", url: "https://www.engadget.com/fifth-of-earth-ocean-floor-mapped-174617719.html" },
      { name: "Nippon Foundation: 20.6% mapped, 2021", url: "https://tnfsa.nippon-foundation.or.jp/news/449476" },
      { name: "SEJ: mapping quest edges past 20%", url: "https://www.sej.org/headlines/mapping-quest-edges-past-20-global-ocean-floor" },
      { name: "NOAA: Seabed 2030, 2022", url: "https://oceanservice.noaa.gov/news/jun22/seabed-2030.html" },
      { name: "Engadget: a quarter of the sea floor mapped, 2022", url: "https://www.engadget.com/quarter-sea-floor-mapped-seabed2030-190032402.html" },
      {
        name: "Ocean News & Technology: a quarter of the ocean mapped, 2023",
        url: "https://oceannews.com/news/milestones/hsh-prince-albert-ii-of-monaco-announces-a-quarter-of-the-ocean-now-mapped/",
      },
      { name: "Eos: seafloor map only 25% done", url: "https://eos.org/articles/new-seafloor-map-only-25-done-with-6-years-to-go" },
      {
        name: "Ocean News & Technology: progress on World Hydrography Day, 2024",
        url: "https://oceannews.com/news/science-technology/seabed-2030-announces-latest-progress-on-world-hydrography-day/",
      },
      { name: "Seabed 2030: 27.3% mapped, 2025", url: "https://seabed2030.org/?p=2903" },
      { name: "The Map Room: 27.3% of the ocean floor mapped", url: "https://www.maproomblog.com/2025/06/27-3-of-the-ocean-floor-has-now-been-mapped/" },
      { name: "Seabed 2030: 28.7% mapped, 2026", url: "https://seabed2030.org/?p=3108" },
      { name: "IHO: global seabed mapping reaches a new milestone", url: "https://iho.int/en/global-seabed-mapping-reaches-new-milestone-as-five-million-square-kilometres-added-in-a-year" },
    ],
  },
} satisfies Record<string, Real<RealData>>;

/** Nodes on a 0 to 100 grid and the links between them: places drawn as circles, and the links between them as planks. */
interface Graph {
  nodes: readonly { id: string; label: string; x: number; y: number; kind: "place" | "link"; hue: number; detail: string }[];
  links: readonly (readonly [from: string, to: string])[];
}

/** Named points in groups, each group in its own colour. */
interface Groups {
  units: { x: string; y: string };
  groups: readonly { name: string; hue: number; points: readonly { label: string; x: number; y: number }[] }[];
}

/** Parent columns that each open a chart of their own parts. */
interface Drill {
  /** What a part is, for the axis of the opened chart: "Type" for eclipse types. */
  partName: string;
  /** The parts each parent splits into, in order, and their palette positions. */
  parts: readonly { label: string; hue: number }[];
  parents: readonly { id: string; label: string; span: string; hue: number; values: readonly number[] }[];
}

/** Datasets with shapes of their own, one demo each, read by their builders by slug. */
export const INTERACTIVE_SHAPES = {
  "drag-node": {
    copy: { caption: "Euler's seven bridges: no walk crosses each once", source: ["Euler (1736)", "Hopkins & Wilson (2004)"], category: "Place" },
    data: {
      nodes: [
        { id: "north", label: "North bank", x: 50, y: 90, kind: "place", hue: 0, detail: "Land" },
        { id: "kneiphof", label: "Kneiphof", x: 30, y: 50, kind: "place", hue: 0, detail: "Island" },
        { id: "lomse", label: "Lomse", x: 74, y: 50, kind: "place", hue: 0, detail: "Island" },
        { id: "south", label: "South bank", x: 50, y: 10, kind: "place", hue: 0, detail: "Land" },
        { id: "merchants", label: "Merchants", x: 20, y: 71, kind: "link", hue: 7, detail: "Bridge (Krämerbrücke)" },
        { id: "blacksmiths", label: "Blacksmiths", x: 40, y: 71, kind: "link", hue: 7, detail: "Bridge (Schmiedebrücke)" },
        { id: "wooden", label: "Wooden", x: 62, y: 74, kind: "link", hue: 7, detail: "Bridge (Holzbrücke)" },
        { id: "green", label: "Green", x: 20, y: 29, kind: "link", hue: 7, detail: "Bridge (Grüne Brücke)" },
        { id: "giblets", label: "Giblets", x: 40, y: 29, kind: "link", hue: 7, detail: "Bridge (Köttelbrücke)" },
        { id: "honey", label: "Honey", x: 52, y: 50, kind: "link", hue: 7, detail: "Bridge (Honigbrücke)" },
        { id: "high", label: "High", x: 86, y: 24, kind: "link", hue: 7, detail: "Bridge (Hohe Brücke)" },
      ],
      links: [
        ["north", "merchants"],
        ["north", "blacksmiths"],
        ["north", "wooden"],
        ["kneiphof", "merchants"],
        ["kneiphof", "blacksmiths"],
        ["kneiphof", "green"],
        ["kneiphof", "giblets"],
        ["kneiphof", "honey"],
        ["south", "green"],
        ["south", "giblets"],
        ["south", "high"],
        ["lomse", "honey"],
        ["lomse", "wooden"],
        ["lomse", "high"],
      ],
    },
    note: "Every land mass touches an odd number of bridges, so no walk can cross each bridge exactly once. Drag the nodes: the connections stay the same.",
    sources: [
      { name: "University of Mainz: Euler's paper E53 in German", url: "https://download.uni-mainz.de/mathematik/Algebraische%20Geometrie/Euler-Kreis%20Mainz/E53.pdf" },
      { name: "Euler Archive: E53", url: "https://scholarlycommons.pacific.edu/euler-works/53/" },
      { name: "University of Basel: Hopkins & Wilson, The Truth about Königsberg", url: "https://bez.unibas.ch/fileadmin/user_upload/bez/Koenigsberg.pdf" },
      { name: "University of Minnesota: Barnett's Königsberg project", url: "https://www-users.cse.umn.edu/~reiner/Classes/Konigsberg.pdf" },
      { name: "Australian Mathematics Trust: What ever happened to those bridges?", url: "https://web.archive.org/web/20120319004148/http://www.amt.edu.au/koenigs.html" },
      { name: "In Your Pocket: the seven bridges of Königsberg", url: "https://www.inyourpocket.com/russia/The-Seven-Bridges-of-Konigsberg_73910f" },
      { name: "Amusing Planet: the seven bridges of Königsberg", url: "https://www.amusingplanet.com/2018/08/the-seven-bridges-of-konigsberg.html" },
    ],
  } satisfies Real<Graph>,
  "select-scatter": {
    copy: {
      caption: "Meteor showers: speed against peak rate",
      source: ["IMO", "American Meteor Society"],
      xAxis: "Entry speed (km/s)",
      yAxis: "Peak rate (meteors an hour)",
      category: "Parent body",
    },
    data: {
      units: { x: " km/s", y: " an hour" },
      groups: [
        {
          name: "Halley's comet",
          hue: 3,
          points: [
            { label: "Eta Aquariids", x: 66, y: 50 },
            { label: "Orionids", x: 66, y: 20 },
          ],
        },
        {
          name: "Other comets",
          hue: 4,
          points: [
            { label: "Perseids", x: 59, y: 110 },
            { label: "Lyrids", x: 49, y: 18 },
            { label: "Leonids", x: 71, y: 15 },
            { label: "Ursids", x: 33, y: 10 },
            { label: "Aurigids", x: 66, y: 6 },
            { label: "Southern Taurids", x: 27, y: 5 },
            { label: "Alpha Capricornids", x: 23, y: 5 },
          ],
        },
        {
          name: "Asteroids",
          hue: 2,
          points: [
            { label: "Geminids", x: 35, y: 150 },
            { label: "Quadrantids", x: 41, y: 120 },
          ],
        },
      ],
    },
    note: "Peak rates assume a perfectly dark sky with the radiant overhead, so real counts are lower. The Geminids and Quadrantids come from rocky parents with asteroid names.",
    sources: [
      { name: "IMO: 2027 meteor shower calendar", url: "https://www.imo.net/files/meteor-shower/cal2027.pdf" },
      { name: "American Meteor Society: meteor shower list", url: "https://www.amsmeteors.org/meteor-showers/2020-meteor-shower-list/" },
      { name: "American Meteor Society: meteor shower calendar", url: "https://www.amsmeteors.org/calendar/" },
      { name: "NASA: Geminids", url: "https://science.nasa.gov/solar-system/meteors-meteorites/geminids/" },
      { name: "NASA: Quadrantids", url: "https://science.nasa.gov/solar-system/meteors-meteorites/quadrantids/" },
      { name: "NASA: Perseids", url: "https://science.nasa.gov/solar-system/meteors-meteorites/perseids/" },
      { name: "NASA: Orionids", url: "https://science.nasa.gov/solar-system/meteors-meteorites/orionids/" },
      { name: "NASA: Eta Aquariids", url: "https://science.nasa.gov/solar-system/meteors-meteorites/eta-aquarids/" },
      { name: "NASA: Lyrids", url: "https://science.nasa.gov/solar-system/meteors-meteorites/lyrids/" },
      { name: "NASA: Leonids", url: "https://science.nasa.gov/solar-system/meteors-meteorites/leonids/" },
      { name: "JPL: meteor streams and their parents", url: "https://ssd.jpl.nasa.gov/sb/meteor_streams.html" },
      { name: "Royal Museums Greenwich: meteor shower guide 2026", url: "https://www.rmg.co.uk/stories/space-astronomy/meteor-shower-guide-2026" },
      { name: "ESA: observing the Aurigid meteor shower", url: "https://www.esa.int/Science_Exploration/Space_Science/Observing_the_Aurigid_Meteor_Shower" },
      { name: "Jenniskens & Vaubaillon (2010): the alpha Capricornid parent", url: "https://iopscience.iop.org/article/10.1088/0004-6256/139/5/1822" },
      { name: "Jenniskens (2004): the Quadrantid parent", url: "https://iopscience.iop.org/article/10.1086/383213" },
      { name: "JAXA ISAS: Phaethon and the Geminids", url: "https://cosmos.isas.jaxa.jp/?p=7904" },
    ],
  } satisfies Real<Groups>,
  "drill-down-column": {
    copy: { caption: "Solar eclipses per century, by type", source: ["NASA", "Paris Observatory"], xAxis: "Century", yAxis: "Solar eclipses", category: "Century" },
    data: {
      partName: "Type",
      parts: [
        { label: "Partial", hue: 9 },
        { label: "Annular or hybrid", hue: 7 },
        { label: "Total", hue: 1 },
      ],
      parents: [
        { id: "c19", label: "19th century", span: "1801–1900", hue: 1, values: [87, 92, 63] },
        { id: "c20", label: "20th century", span: "1901–2000", hue: 3, values: [78, 79, 71] },
        { id: "c21", label: "21st century", span: "2001–2100", hue: 0, values: [77, 79, 68] },
        { id: "c22", label: "22nd century", span: "2101–2200", hue: 4, values: [79, 91, 65] },
        { id: "c23", label: "23rd century", span: "2201–2300", hue: 2, values: [92, 89, 67] },
      ],
    },
    note: "Annular and hybrid eclipses share a column, because canons sort a few borderline eclipses differently. The 22nd and 23rd centuries are predictions.",
    sources: [
      { name: "NASA: Five Millennium Catalog of Solar Eclipses", url: "https://eclipse.gsfc.nasa.gov/SEcat5/SEcatalog.html" },
      { name: "NASA: solar eclipses of 1801 to 1900", url: "https://eclipse.gsfc.nasa.gov/SEcat5/SE1801-1900.html" },
      { name: "NASA: solar eclipses of 1901 to 2000", url: "https://eclipse.gsfc.nasa.gov/SEcat5/SE1901-2000.html" },
      { name: "NASA: solar eclipses of 2001 to 2100", url: "https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html" },
      { name: "NASA: solar eclipses of 2101 to 2200", url: "https://eclipse.gsfc.nasa.gov/SEcat5/SE2101-2200.html" },
      { name: "NASA: solar eclipses of 2201 to 2300", url: "https://eclipse.gsfc.nasa.gov/SEcat5/SE2201-2300.html" },
      { name: "US Naval Observatory: solar eclipses by year", url: "https://aa.usno.navy.mil/api/eclipses/solar/year?year=1801" },
      { name: "Paris Observatory IMCCE: Opale eclipse service", url: "https://opale.imcce.fr/webservices/eclipse/" },
      { name: "HM Nautical Almanac Office: Eclipses Online, archived", url: "https://web.archive.org/cdx/search/cdx?url=astro.ukho.gov.uk/eclipse/*" },
    ],
  } satisfies Real<Drill>,
} satisfies Record<string, Real>;
