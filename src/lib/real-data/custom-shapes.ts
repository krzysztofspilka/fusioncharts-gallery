import type { Real } from "@/lib/real-data/types";

/**
 * Real data for the Custom drawings that load with the hierarchy, shapes and voronoi builder families, keyed by slug.
 * Only those builders import it, so the data stays out of every other page. Every number and source comes from
 * `docs/real-world-data/custom.md`, where the notes explain each choice.
 */

/** A whole split into named parts: a leaf has a value, a branch has children. */
export interface Tree {
  name: string;
  value?: number;
  children?: Tree[];
}

/** Raw values for each group, such as one body mass per penguin. */
interface Groups {
  groups: string[];
  values: number[][];
}

/** Words with how many times each appears, most used first. */
interface WordCounts {
  words: string[];
  counts: number[];
}

/** The share of hours in each direction and speed band: one row per direction, one share per band, adding up to 100. */
interface WindShares {
  directions: string[];
  /** Direction names as a screen reader should say them. */
  spoken: string[];
  speeds: string[];
  shares: number[][];
}

/** One value for each hour of the day in each ring: a row per ring, innermost first, and 24 hours from midnight. */
interface RingHours {
  rings: string[];
  values: number[][];
}

/** Regions, each with its countries and their values. */
interface Regions {
  regions: { name: string; children: [string, number][] }[];
}

/** One value per category, with a second label for each. */
interface Peaks {
  categories: string[];
  detail: { head: string; values: string[] };
  values: number[];
}

export const CUSTOM_SHAPES = {
  "flame-chart": {
    copy: { caption: "Where Apollo 11's 195 hours went", source: ["NASA", "The Planetary Society"], suffix: " min" },
    data: {
      name: "Apollo 11",
      children: [
        {
          name: "Outbound",
          children: [
            { name: "Earth orbit", value: 170 },
            { name: "To the Moon", value: 4380 },
          ],
        },
        {
          name: "At the Moon",
          children: [
            { name: "Moon orbit", value: 1462 },
            { name: "Descent", value: 154 },
            {
              name: "Surface",
              children: [
                { name: "Prep", value: 382 },
                { name: "Moonwalk", value: 151 },
                { name: "Rest", value: 763 },
              ],
            },
            { name: "Rendezvous", value: 221 },
            { name: "Docked", value: 441 },
          ],
        },
        {
          name: "Homeward",
          children: [
            { name: "To Earth", value: 3579 },
            { name: "Re-entry", value: 16 },
          ],
        },
      ],
    } satisfies Tree,
    note: "Each block runs from one event in the mission's timeline to the next, timed from launch and rounded to the minute.",
    sources: [
      { name: "NASA: Apollo 11 mission report", url: "https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf" },
      { name: "NASA History Office: Apollo by the Numbers", url: "https://www.nasa.gov/wp-content/uploads/2023/04/sp-4029.pdf" },
      { name: "The Planetary Society: Apollo 11", url: "https://www.planetary.org/space-missions/apollo-11" },
      { name: "Lunar and Planetary Institute: Apollo 11", url: "https://www.lpi.usra.edu/lunar/missions/apollo/apollo_11/" },
      { name: "Smithsonian Air and Space Museum: Apollo 11 timeline", url: "https://airandspace.si.edu/apollo-11-timeline" },
    ],
  },
  "partition-chart": {
    copy: { caption: "Earth's 4,567 million years, by eon and era", source: ["ICS", "Geologic TimeScale Foundation"], suffix: " M years" },
    data: {
      name: "Earth's history",
      children: [
        { name: "Hadean", value: 536 },
        {
          name: "Archean",
          children: [
            { name: "Eoarchean", value: 431 },
            { name: "Paleoarchean", value: 400 },
            { name: "Mesoarchean", value: 400 },
            { name: "Neoarchean", value: 300 },
          ],
        },
        {
          name: "Proterozoic",
          children: [
            { name: "Paleoproterozoic", value: 900 },
            { name: "Mesoproterozoic", value: 600 },
            { name: "Neoproterozoic", value: 461.2 },
          ],
        },
        {
          name: "Phanerozoic",
          children: [
            { name: "Paleozoic", value: 286.9 },
            { name: "Mesozoic", value: 185.9 },
            { name: "Cenozoic", value: 66 },
          ],
        },
      ],
    } satisfies Tree,
    note: "Lengths in million years, from the 2026 chart. The Archean's start moved from 4,000 to 4,031 million years ago in 2023, and the older GTS2020 chart agrees on every other boundary.",
    sources: [
      { name: "International Commission on Stratigraphy: chart v2026/06", url: "https://stratigraphy.org/ICSchart/ChronostratChart2026-06.pdf" },
      { name: "International Commission on Stratigraphy: chart change log", url: "https://stratigraphy.org/ICSchart/ChangeLog2012-2026.txt" },
      { name: "Geologic TimeScale Foundation: GTS2020 chart", url: "https://www.timescalefoundation.org/charts/GTS2020.pdf" },
      { name: "University of Maryland: the geologic timescale 2024", url: "https://geol.umd.edu/~tholtz/G102/geocolumn2025.pdf" },
    ],
  },
  "violin-plot": {
    copy: { caption: "Gentoo penguins come in two typical sizes", source: ["Palmer Station LTER", "palmerpenguins"], suffix: " g" },
    data: {
      groups: ["Adélie", "Chinstrap", "Gentoo"],
      values: [
      [
        3750, 3800, 3250, 3450, 3650, 3625, 4675, 3475, 4250, 3300, 3700, 3200, 3800, 4400, 3700,
        3450, 4500, 3325, 4200, 3400, 3600, 3800, 3950, 3800, 3800, 3550, 3200, 3150, 3950, 3250,
        3900, 3300, 3900, 3325, 4150, 3950, 3550, 3300, 4650, 3150, 3900, 3100, 4400, 3000, 4600,
        3425, 2975, 3450, 4150, 3500, 4300, 3450, 4050, 2900, 3700, 3550, 3800, 2850, 3750, 3150,
        4400, 3600, 4050, 2850, 3950, 3350, 4100, 3050, 4450, 3600, 3900, 3550, 4150, 3700, 4250,
        3700, 3900, 3550, 4000, 3200, 4700, 3800, 4200, 3350, 3550, 3800, 3500, 3950, 3600, 3550,
        4300, 3400, 4450, 3300, 4300, 3700, 4350, 2900, 4100, 3725, 4725, 3075, 4250, 2925, 3550,
        3750, 3900, 3175, 4775, 3825, 4600, 3200, 4275, 3900, 4075, 2900, 3775, 3350, 3325, 3150,
        3500, 3450, 3875, 3050, 4000, 3275, 4300, 3050, 4000, 3325, 3500, 3500, 4475, 3425, 3900,
        3175, 3975, 3400, 4250, 3400, 3475, 3050, 3725, 3000, 3650, 4250, 3475, 3450, 3750, 3700,
        4000,
      ],
      [
        3500, 3900, 3650, 3525, 3725, 3950, 3250, 3750, 4150, 3700, 3800, 3775, 3700, 4050, 3575,
        4050, 3300, 3700, 3450, 4400, 3600, 3400, 2900, 3800, 3300, 4150, 3400, 3800, 3700, 4550,
        3200, 4300, 3350, 4100, 3600, 3900, 3850, 4800, 2700, 4500, 3950, 3650, 3550, 3500, 3675,
        4450, 3400, 4300, 3250, 3675, 3325, 3950, 3600, 4050, 3350, 3450, 3250, 4050, 3800, 3525,
        3950, 3650, 3650, 4000, 3400, 3775, 4100, 3775,
      ],
      [
        4500, 5700, 4450, 5700, 5400, 4550, 4800, 5200, 4400, 5150, 4650, 5550, 4650, 5850, 4200,
        5850, 4150, 6300, 4800, 5350, 5700, 5000, 4400, 5050, 5000, 5100, 4100, 5650, 4600, 5550,
        5250, 4700, 5050, 6050, 5150, 5400, 4950, 5250, 4350, 5350, 3950, 5700, 4300, 4750, 5550,
        4900, 4200, 5400, 5100, 5300, 4850, 5300, 4400, 5000, 4900, 5050, 4300, 5000, 4450, 5550,
        4200, 5300, 4400, 5650, 4700, 5700, 4650, 5800, 4700, 5550, 4750, 5000, 5100, 5200, 4700,
        5800, 4600, 6000, 4750, 5950, 4625, 5450, 4725, 5350, 4750, 5600, 4600, 5300, 4875, 5550,
        4950, 5400, 4750, 5650, 4850, 5200, 4925, 4875, 4625, 5250, 4850, 5600, 4975, 5500, 4725,
        5500, 4700, 5500, 4575, 5500, 5000, 5950, 4650, 5500, 4375, 5850, 4875, 6000, 4925, 4850,
        5750, 5200, 5400,
      ],
      ],
    } satisfies Groups,
    note: "Adult penguins weighed on the Palmer Archipelago, Antarctica, from 2007 to 2009. Two birds with no recorded mass are left out.",
    sources: [
      { name: "palmerpenguins: Palmer Archipelago penguin data", url: "https://allisonhorst.github.io/palmerpenguins/" },
      { name: "seaborn-data: penguins.csv", url: "https://github.com/mwaskom/seaborn-data/blob/master/penguins.csv" },
      { name: "Gorman, Williams and Fraser (PLOS ONE, 2014)", url: "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0090081" },
      {
        name: "Palmer Station LTER (EDI): Adélie penguin data",
        url: "https://cn.dataone.org/cn/v2/resolve/https%3A%2F%2Fpasta.lternet.edu%2Fpackage%2Fdata%2Feml%2Fknb-lter-pal%2F219%2F5%2F002f3893385f710df69eeebe893144ff",
      },
      {
        name: "Palmer Station LTER (EDI): Gentoo penguin data",
        url: "https://cn.dataone.org/cn/v2/resolve/https%3A%2F%2Fpasta.lternet.edu%2Fpackage%2Fdata%2Feml%2Fknb-lter-pal%2F220%2F7%2Fe03b43c924f226486f2f0ab6709d2381",
      },
      {
        name: "Palmer Station LTER (EDI): Chinstrap penguin data",
        url: "https://cn.dataone.org/cn/v2/resolve/https%3A%2F%2Fpasta.lternet.edu%2Fpackage%2Fdata%2Feml%2Fknb-lter-pal%2F221%2F8%2Ffe853aa8f7a59aa84cdd3197619ef462",
      },
    ],
  },
  "word-cloud": {
    copy: { caption: "Most used words in the Universal Declaration of Human Rights", source: ["United Nations", "OHCHR"], suffix: " uses" },
    data: {
      words: [
        "right", "everyone", "rights", "human", "equal", "freedom", "freedoms", "law", "entitled", "protection",
        "nations", "social", "education", "free", "family", "fundamental", "full", "declaration", "dignity", "united",
        "person", "society", "national", "international", "religion", "country", "public", "recognition", "enjoy", "promote",
        "development", "peoples", "universal", "respect", "discrimination", "penal", "offence", "state", "nationality", "acts",
        "conscience", "belief", "common", "life", "member", "observance", "act", "property", "basis", "limitation",
      ],
      counts: [
        33, 30, 21, 12, 11, 11, 10, 9, 9, 9,
        8, 8, 8, 7, 6, 6, 6, 6, 5, 5,
        5, 5, 5, 5, 5, 5, 5, 4, 4, 4,
        4, 4, 4, 4, 4, 4, 4, 4, 4, 3,
        3, 3, 3, 3, 3, 3, 3, 3, 3, 3,
      ],
    } satisfies WordCounts,
    note: "The count leaves out small words such as “the” and “shall”. Singular and plural forms are counted apart.",
    sources: [
      { name: "United Nations: Universal Declaration of Human Rights", url: "https://www.un.org/en/about-us/universal-declaration-of-human-rights" },
      { name: "OHCHR: Universal Declaration, English text", url: "https://www.ohchr.org/en/human-rights/universal-declaration/translations/english" },
    ],
  },
  "wind-rose": {
    copy: { caption: "Gibraltar's wind comes from the east or the west", source: ["Iowa Environmental Mesonet", "NOAA NCEI"], suffix: "%" },
    data: {
      directions: ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"],
      spoken: [
        "north", "north-northeast", "northeast", "east-northeast", "east", "east-southeast", "southeast", "south-southeast",
        "south", "south-southwest", "southwest", "west-southwest", "west", "west-northwest", "northwest", "north-northwest",
      ],
      speeds: ["0 to 5", "5 to 10", "10 to 15", "15+"],
      shares: [
        [0.4, 0.0, 0.0, 0.0],
        [1.0, 0.1, 0.0, 0.0],
        [2.9, 0.7, 0.0, 0.0],
        [5.4, 4.8, 0.2, 0.0],
        [11.0, 11.5, 3.3, 0.4],
        [2.5, 1.6, 0.1, 0.0],
        [0.6, 0.1, 0.0, 0.0],
        [0.3, 0.0, 0.0, 0.0],
        [0.9, 0.6, 0.0, 0.0],
        [2.7, 3.0, 0.0, 0.0],
        [4.8, 3.8, 0.1, 0.0],
        [7.8, 4.8, 0.2, 0.0],
        [7.9, 13.0, 0.6, 0.0],
        [1.4, 0.9, 0.0, 0.0],
        [0.4, 0.0, 0.0, 0.0],
        [0.2, 0.0, 0.0, 0.0],
      ],
    } satisfies WindShares,
    note: "Hourly reports from Gibraltar airport from 2021 to 2025. The Strait of Gibraltar funnels the wind between the Atlantic and the Mediterranean.",
    sources: [
      { name: "Iowa Environmental Mesonet: Gibraltar weather reports", url: "https://mesonet.agron.iastate.edu/request/download.phtml?network=GI__ASOS" },
      { name: "NOAA NCEI: Integrated Surface Database", url: "https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database" },
      { name: "Hidalgo and Gallego (Atmósfera, 2019): easterly winds in the Strait", url: "https://www.redalyc.org/journal/565/56562233002/html/" },
    ],
  },
  "radar-heat-map": {
    copy: { caption: "When thunder rolls over Singapore, by month and hour", source: ["Iowa Environmental Mesonet", "NOAA NCEI"], suffix: "%" },
    data: {
      rings: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      values: [
        [0, 0.2, 0, 0.3, 0.6, 0.5, 0.3, 0.2, 1.1, 1.3, 1.1, 0.6, 0.5, 1.4, 3.5, 4.2, 6.3, 5.8, 2.9, 1.3, 0.2, 0, 0.5, 0.5],
        [0, 0, 0, 0.2, 0.2, 0, 0.2, 0, 0.4, 0.2, 0, 0, 0.7, 1.2, 0.9, 0.4, 2.3, 3.7, 4.4, 0.5, 0.4, 0.4, 0, 0.5],
        [0.6, 0.3, 0, 0.3, 0.6, 0.8, 0.8, 0.5, 1, 1.5, 0.5, 0.8, 1.9, 3.7, 4.5, 6.4, 8.9, 7.6, 3.8, 1.6, 0, 0, 0, 0.2],
        [1.2, 1.2, 2, 2.2, 3.3, 3.3, 3.8, 3.4, 2.8, 3.2, 3.1, 4.1, 5.5, 10.3, 14.8, 16.2, 17.2, 12.7, 7.5, 3.3, 1.3, 1.3, 0.8, 0.7],
        [1.6, 2.4, 1.8, 2.4, 1.9, 3.1, 3.7, 3.2, 4, 3.9, 4, 6.3, 6.1, 8.2, 10.4, 11.4, 9.3, 8.1, 5.5, 2.4, 2.4, 2.9, 1.6, 0.8],
        [0, 1.2, 0.8, 2.5, 2.5, 2.2, 2.5, 1.7, 2.5, 2.6, 4, 5.5, 6, 7.7, 7.4, 6.1, 6.5, 6.5, 3.5, 2.2, 2.2, 2, 1.5, 0.8],
        [0.2, 0.5, 0.3, 1.5, 1, 2.4, 2.7, 1.9, 3.1, 3.7, 1.9, 2.7, 3.9, 3.7, 3.7, 6.1, 4.5, 2.6, 2.1, 2.1, 1.3, 1.6, 0.8, 0],
        [0, 0.3, 0.8, 1.5, 1.3, 1.8, 1.9, 1.8, 2.7, 3.1, 3.4, 3.2, 3.4, 6.1, 7.1, 6.7, 3.9, 3.2, 2.7, 1.8, 0.6, 0.5, 0.8, 0.2],
        [0.5, 0.8, 0.5, 0.8, 2, 2, 2, 2.2, 1.3, 2.2, 1.7, 1.8, 3.5, 6.4, 7.5, 5.5, 6.2, 4.8, 2, 1.8, 1.2, 0.7, 0.5, 0.5],
        [1.1, 1.1, 2.4, 2.3, 3.7, 3.9, 3.5, 3.7, 2.4, 2.9, 3.1, 4.3, 5.6, 8.3, 11.2, 10.8, 7.4, 7.1, 3.9, 1.9, 1.6, 1.1, 1, 1.6],
        [1.2, 1.8, 2.5, 2.8, 4, 4.5, 5.3, 4, 3.3, 2.8, 2, 2.5, 4.7, 9.1, 12.7, 16.8, 14.9, 13.3, 6.3, 3.3, 1.8, 1.2, 1.2, 1],
        [1, 1.3, 2.1, 1.8, 1.9, 1.8, 1.3, 1.5, 1.1, 1.3, 0.6, 0.8, 1.9, 3.3, 6.8, 9.1, 12.3, 13.1, 9.1, 3.9, 2.3, 0.6, 1.3, 1.1],
      ],
    } satisfies RingHours,
    note: "Each cell is the share of half-hourly weather reports at Changi Airport that heard thunder, 2015 to 2024, in local time. The two archives agree within 1.6 points in every cell.",
    sources: [
      { name: "Iowa Environmental Mesonet: Singapore Changi weather reports", url: "https://mesonet.agron.iastate.edu/sites/site.php?station=WSSS&network=SG__ASOS" },
      { name: "NOAA NCEI: Integrated Surface Database, station 48698099999", url: "https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database" },
      { name: "NOAA: global hourly data on AWS", url: "https://noaa-global-hourly-pds.s3.amazonaws.com/index.html" },
    ],
  },
  "voronoi-treemap": {
    copy: { caption: "Where the world's coffee grew, 2024/25", source: ["USDA", "International Coffee Organization"], suffix: " M bags" },
    data: {
      regions: [
        { name: "South America", children: [["Brazil", 65.5], ["Colombia", 14.8], ["Peru", 4.1], ["Others", 0.9]] },
        { name: "Asia and Oceania", children: [["Vietnam", 29], ["Indonesia", 10.7], ["India", 6.1], ["Others", 6.2]] },
        { name: "Africa", children: [["Ethiopia", 11.5], ["Uganda", 6.7], ["Others", 4.5]] },
        { name: "Central America and Mexico", children: [["Honduras", 5.2], ["Mexico", 3.9], ["Guatemala", 3.3], ["Others", 4.8]] },
      ],
    } satisfies Regions,
    note: "Production in million 60 kg bags, as USDA estimates it. Others holds each region's smaller producers.",
    sources: [
      { name: "USDA Foreign Agricultural Service: Coffee, World Markets and Trade", url: "https://apps.fas.usda.gov/psdonline/circulars/coffee.pdf" },
      { name: "USDA Foreign Agricultural Service: coffee data by country", url: "https://apps.fas.usda.gov/psdonline/downloads/psd_coffee_csv.zip" },
      { name: "International Coffee Organization: Coffee Market Report, October 2025", url: "https://www.ico.org/documents/cy2025-26/cmr-1025-e.pdf" },
      { name: "International Coffee Organization: Coffee Market Report, August 2025", url: "https://ico.org/documents/cy2024-25/cmr-0825-e.pdf" },
      {
        name: "Bloomberg Línea: Colombia's best coffee year in three decades",
        url: "https://www.bloomberglinea.com/latinoamerica/colombia/colombia-cerro-el-ano-cafetero-con-la-mejor-produccion-en-mas-de-tres-decadas/",
      },
      {
        name: "Itatiaia: Conab's final survey of Brazil's 2024 crop",
        url: "https://www.itatiaia.com.br/agro/safra-de-cafe-tem-queda-de-1-6-e-encerra-2024-com-54-2-milhoes-de-sacas-aponta-conab",
      },
    ],
  },
  "curved-columns": {
    copy: { caption: "The highest peak on each of the seven continents", source: ["USGS", "National Geographic"], suffix: " m" },
    data: {
      categories: ["Everest", "Aconcagua", "Denali", "Kilimanjaro", "Elbrus", "Vinson", "Puncak Jaya"],
      detail: { head: "Continent", values: ["Asia", "South America", "North America", "Africa", "Europe", "Antarctica", "Oceania"] },
      values: [8849, 6961, 6190, 5895, 5642, 4892, 4884],
    } satisfies Peaks,
    note: "Oceania counts Puncak Jaya in New Guinea. Australia's highest peak, Kosciuszko, is 2,228 m.",
    sources: [
      { name: "Al Jazeera: Everest's revised height", url: "https://www.aljazeera.com/news/2020/12/8/mt-everest-nepal-china-announce-revised-height-at-8848-metres" },
      { name: "China Daily: Qomolangma remeasured at 8,848.86 m", url: "https://govt.chinadaily.com.cn/s/202012/09/WS5fd09fc4498eaba5051bd741/qomolangma-remeasured-at-8-848-86-m.html" },
      { name: "RPP: Aconcagua's new official height", url: "https://rpp.pe/lima/actualidad/nueva-altura-oficial-del-cerro-aconcagua-es-de-69608-metros-noticia-518097" },
      { name: "UIAA: Aconcagua", url: "https://www.theuiaa.org/aconcagua" },
      { name: "USGS: Denali's new elevation", url: "https://www.usgs.gov/news/national-news-release/new-elevation-nations-highest-peak" },
      { name: "US National Park Service: Denali summit survey", url: "https://www.nps.gov/articles/denali-crp-summit-survey.htm" },
      { name: "IUCN World Heritage Outlook: Kilimanjaro", url: "https://worldheritageoutlook.iucn.org/node/1030" },
      { name: "National Geographic: Kilimanjaro", url: "https://education.nationalgeographic.org/resource/kilimanjaro/" },
      { name: "NASA Earth Observatory: Mount Elbrus", url: "https://science.nasa.gov/earth/earth-observatory/mt-elbrus-3603" },
      { name: "WorldAtlas: Mount Elbrus", url: "https://www.worldatlas.com/articles/where-does-mount-elbrus-rise.html" },
      { name: "USGS: Craddock Massif and Vinson Massif remeasured", url: "https://www.usgs.gov/publications/craddock-massif-and-vinson-massif-remeasured" },
      { name: "National Geographic: Mount Vinson", url: "https://education.nationalgeographic.org/resource/mount-vinson/" },
      { name: "NASA Earth Observatory: Puncak Jaya", url: "https://science.nasa.gov/earth/earth-observatory/puncak-jaya-indonesia-4781/" },
      { name: "National Geographic: Puncak Jaya", url: "https://education.nationalgeographic.org/resource/puncak-jaya/" },
      { name: "Geoscience Australia: highest mountains", url: "https://www.ga.gov.au/scientific-topics/national-location-information/landforms/highest-mountains" },
      { name: "National Geographic: Mount Kosciuszko", url: "https://education.nationalgeographic.org/resource/mount-kosciuszko/" },
    ],
  },
} satisfies Record<string, Real>;
