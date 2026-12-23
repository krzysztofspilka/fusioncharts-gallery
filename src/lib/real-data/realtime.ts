import type { Real, Source } from "@/lib/real-data/types";

/** A live series that moves at random inside real limits, from a real starting value. */
export interface Walk {
  name: string;
  start: number;
  min: number;
  max: number;
  step: number;
}

/** A gauge's coloured band: a design choice, labelled with what the range means. */
export interface Band {
  min: number;
  max: number;
  label: string;
  /** Theme palette position. */
  hue: number;
}

const BIRTHS: readonly Source[] = [
  { name: "UN World Population Prospects 2024, via Our World in Data", url: "https://ourworldindata.org/grapher/annual-number-of-births-by-world-region" },
  { name: "US Census Bureau: world population on New Year's Day 2025", url: "https://www.census.gov/newsroom/press-releases/2024/population-new-years-day.html" },
];

const NIAGARA: readonly Source[] = [
  { name: "International Joint Commission: how much water goes over the falls", url: "https://ijc.org/nbc/watershed/faq/2" },
  { name: "Government of Canada: the 1950 Niagara River treaty", url: "https://www.treaty-accord.gc.ca/text-texte.aspx?id=100418" },
];

/**
 * Real reference values for the Real-time demos whose builders load with every page, keyed by slug. The live movement
 * is simulated inside these values, and each chart says so. Every number and source comes from
 * `docs/real-world-data/realtime-time-project.md`.
 */
export const REALTIME = {
  "realtime-line": {
    copy: { caption: "Solar wind reaching Earth, live", source: ["NOAA SWPC", "NASA"], yAxis: "Speed", suffix: " km/s", range: { min: 200, max: 900, steps: 7 } },
    data: {
      live: "Live values simulated",
      intervalMs: 800,
      series: [{ name: "Solar wind speed", start: 400, min: 300, max: 800, step: 30 }],
      facts: [
        ["Usual slow wind", "about 400 km/s"],
        ["Fast wind from coronal holes", "500 to 800 km/s"],
        ["Slowest, over streamers", "300 km/s"],
      ],
    },
    note: "The line starts at 400 km/s and moves at random between 300 and 800 km/s, the range both sources give. NOAA publishes the measured speed every minute.",
    sources: [
      { name: "NOAA SWPC: the solar wind", url: "https://www.spaceweather.gov/phenomena/solar-wind" },
      { name: "NASA Marshall: the solar wind", url: "https://solarscience.msfc.nasa.gov/SolarWind.shtml" },
      { name: "NOAA SWPC: real-time solar wind, one value a minute", url: "https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json" },
    ],
  },
  "realtime-line-dual-axis": {
    copy: { caption: "Apollo 11's climb to orbit, replayed", source: ["NASA", "Boeing"], xAxis: "Time after liftoff (minutes:seconds)" },
    data: {
      live: "Replayed ten seconds at a time",
      altitude: { name: "Altitude", suffix: " km", max: 200 },
      speed: { name: "Speed", suffix: " km/s", max: 8 },
      /** Seconds after liftoff, altitude in km and speed relative to the ground in km/s. */
      keyframes: [
        { event: "Liftoff", t: 0, altitude: 0.1, speed: 0 },
        { event: "Mach 1", t: 66, altitude: 7.8, speed: 0.32 },
        { event: "Max Q", t: 83, altitude: 13.6, speed: 0.5 },
        { event: "First stage centre engine off", t: 135, altitude: 44.0, speed: 1.62 },
        { event: "First stage off", t: 161.6, altitude: 66.1, speed: 2.39 },
        { event: "Second stage centre engine off", t: 460.6, altitude: 180.2, speed: 5.3 },
        { event: "Second stage off", t: 548.2, altitude: 187.3, speed: 6.51 },
        { event: "Third stage first burn off", t: 699.3, altitude: 191.1, speed: 7.39 },
        { event: "In Earth orbit", t: 709.3, altitude: 191.1, speed: 7.39 },
      ],
    },
    note: "Each point is ten seconds of flight. The keyframes are measured, and the points between them are interpolated in straight lines. Speed is measured against the ground below.",
    sources: [
      { name: "NASA: Apollo by the Numbers, Apollo 11 ascent", url: "https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11d_Ascent_Phase.htm" },
      { name: "Boeing: Apollo/Saturn V Postflight Trajectory AS-506, 1969", url: "https://archive.org/details/apollo-saturn-v-postflight-trajectory-as-506" },
      { name: "NASA Marshall: Saturn V flight evaluation report AS-506", url: "https://ibiblio.org/apollo/Documents/lvfea-AS506-Apollo11.pdf" },
      { name: "German Aerospace Center: Apollo 11 Reloaded, 2021", url: "https://elib.dlr.de/140508/1/apollo11_reloaded.pdf" },
      { name: "Apollo 11 Flight Journal: launch and reaching Earth orbit", url: "https://apollojournals.org/afj/ap11fj/01launch.html" },
    ],
  },
  "realtime-area": {
    copy: { caption: "Water over Niagara Falls through a summer day", source: ["IJC", "Government of Canada"], yAxis: "Flow", suffix: " m³/s", range: { min: 0, max: 3500, steps: 7 } },
    data: {
      live: "A day in time-lapse, the wobble simulated",
      dayMinimum: 2832,
      nightMinimum: 1416,
      dayFrom: 8,
      dayTo: 22,
      facts: [
        ["By day, 08:00 to 22:00, 1 April to 15 September", "at least 2,832 m³/s"],
        ["By day, 08:00 to 20:00, 16 September to 31 October", "at least 2,832 m³/s"],
        ["At night and the rest of the year", "at least 1,416 m³/s"],
      ],
    },
    note: "Each point is 15 minutes of a summer day. The step at 22:00 and 08:00 is the 1950 treaty's: half as much water goes over the falls at night, and more goes to the power stations. The small movement above each minimum is simulated.",
    sources: [
      ...NIAGARA,
      { name: "Niagara Falls Tourism: the falls", url: "https://www.niagarafallstourism.com/niagara-region/city-of-niagara-falls/the-falls/" },
    ],
  },
  "realtime-column": {
    copy: { caption: "Babies born worldwide every 5 seconds", source: ["United Nations", "US Census Bureau"], yAxis: "Births in 5 seconds", range: { min: 0, max: 30, steps: 6 } },
    data: {
      live: "Counts simulated at the real rate",
      intervalMs: 5000,
      series: [{ name: "Births", start: 21, min: 15, max: 27, step: 4 }],
      facts: [
        ["Births worldwide in 2023", "132,110,264"],
        ["Births a second", "about 4.2"],
        ["Births in 5 seconds", "about 21"],
      ],
    },
    note: "A new column arrives every 5 seconds. 132.1 million births a year is 4.19 a second, or about 21 every 5 seconds; the count in each column is simulated around that rate.",
    sources: BIRTHS,
  },
  "realtime-stacked-area": {
    copy: { caption: "Where the Niagara River goes through a summer day", source: ["IJC", "Government of Canada"], yAxis: "Flow", suffix: " m³/s", range: { min: 0, max: 7000, steps: 7 } },
    data: {
      live: "A day in time-lapse, the wobble simulated",
      river: 6013,
      dayMinimum: 2832,
      nightMinimum: 1416,
      dayFrom: 8,
      dayTo: 22,
      series: ["Over the falls", "To Canada's power stations", "To US power stations"],
      facts: [
        ["Average river flow in July, 1900 to 2019", "6,013 m³/s"],
        ["Over the falls by day in summer, at least", "2,832 m³/s"],
        ["Over the falls at night, at least", "1,416 m³/s"],
        ["Water for power", "the rest, shared equally"],
      ],
    },
    note: "Each point is 15 minutes of a summer day. The top edge is the whole river. The 1950 treaty sets how much must go over the falls and shares the rest equally between Canada and the United States for power. The small movement is simulated.",
    sources: [
      ...NIAGARA,
      { name: "International Niagara Board of Control: 135th report, table 3", url: "https://www.ijc.org/sites/default/files/2020-12/135.pdf" },
      { name: "The Canadian Encyclopedia: Niagara River", url: "https://www.thecanadianencyclopedia.ca/en/article/niagara-river" },
      {
        name: "USGS: Niagara River at Buffalo, monthly means",
        url: "https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=04216000&statReportType=monthly&parameterCd=00060",
      },
    ],
  },
  "realtime-stacked-column": {
    copy: { caption: "Births every 5 seconds, by region", source: ["United Nations", "US Census Bureau"], yAxis: "Births in 5 seconds", range: { min: 0, max: 30, steps: 6 } },
    data: {
      live: "Counts simulated at the real rate",
      intervalMs: 5000,
      series: [
        { name: "Asia", start: 10, min: 6, max: 15, step: 3 },
        { name: "Africa", start: 7, min: 4, max: 11, step: 2 },
        { name: "Rest of the world", start: 3, min: 1, max: 6, step: 1 },
      ],
      facts: [
        ["Asia, births in 2023", "65,645,040"],
        ["Africa, births in 2023", "46,063,890"],
        ["Rest of the world, births in 2023", "20,401,334"],
      ],
    },
    note: "A new column arrives every 5 seconds. In 2023 Asia accounted for about 10.4 births in every 5 seconds and Africa for 7.3. The rest of the world added 3.2. Each column's counts are simulated around those rates.",
    sources: [
      ...BIRTHS,
      { name: "US Census Bureau: International Database", url: "https://www.census.gov/programs-surveys/international-programs/about/idb.html" },
    ],
  },
  "realtime-angular-gauge": {
    copy: { caption: "Usain Bolt's 9.58, replayed as a speedometer", source: ["IAAF", "Journal of Human Kinetics"], suffix: " km/h", range: { min: 0, max: 50 } },
    data: {
      live: "Replayed one 10 m stretch a second",
      bands: [
        { min: 0, max: 25, label: "Start", hue: 3 },
        { min: 25, max: 40, label: "Accelerating", hue: 1 },
        { min: 40, max: 50, label: "Top speed", hue: 0 },
      ],
      /** Average speed over each 10 m of the race, from the laser measurements. */
      splits: [
        { segment: "0 to 10 m", seconds: 1.89, kmh: 19.0 },
        { segment: "10 to 20 m", seconds: 0.99, kmh: 36.4 },
        { segment: "20 to 30 m", seconds: 0.9, kmh: 40.0 },
        { segment: "30 to 40 m", seconds: 0.86, kmh: 41.9 },
        { segment: "40 to 50 m", seconds: 0.83, kmh: 43.4 },
        { segment: "50 to 60 m", seconds: 0.82, kmh: 43.9 },
        { segment: "60 to 70 m", seconds: 0.81, kmh: 44.4 },
        { segment: "70 to 80 m", seconds: 0.82, kmh: 43.9 },
        { segment: "80 to 90 m", seconds: 0.83, kmh: 43.4 },
        { segment: "90 to 100 m", seconds: 0.83, kmh: 43.4 },
      ],
    },
    note: "Berlin, 16 August 2009. Each speed is the average over 10 m: the distance divided by the laser-timed split. The first includes his 0.146 s reaction to the gun. The coloured bands are a design choice.",
    sources: [
      { name: "IAAF: biomechanical analysis of the sprints, Berlin 2009", url: "http://www.meathathletics.ie/devathletes/pdf/Biomechanics%20of%20Sprints.pdf" },
      { name: "Journal of Human Kinetics: three best 100 m performances ever", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3661886/" },
      { name: "Track & Field News: Bolt's Berlin records", url: "https://trackandfieldnews.com/wp-content/uploads/2019/08/Bolt-Berlin-WRs.pdf" },
      { name: "Bioengineering: a reanalysis of the laser data, 2023", url: "https://www.mdpi.com/2306-5354/10/11/1254" },
    ],
  },
  "realtime-linear-gauge": {
    copy: { caption: "Old Faithful: minutes since the last eruption", source: ["US National Park Service", "USGS"], suffix: " min", range: { min: 0, max: 140 } },
    data: {
      live: "Time-lapse, one minute a second",
      start: 62,
      /** The simulated eruption comes at a random minute inside the predicted window. */
      resetBetween: [84, 104] as [number, number],
      bands: [
        { min: 0, max: 50, label: "Too soon", hue: 3 },
        { min: 50, max: 84, label: "Possible", hue: 4 },
        { min: 84, max: 104, label: "Predicted window", hue: 0 },
        { min: 104, max: 140, label: "Any minute now", hue: 2 },
      ],
      facts: [
        ["Average time between eruptions (USGS)", "94 minutes, give or take 10"],
        ["Average time between eruptions (NPS)", "about 90 minutes"],
        ["Shortest and longest gaps (NPS)", "50 and 127 minutes"],
        ["How long an eruption lasts", "1.5 to 5 minutes"],
      ],
    },
    note: "The predicted window is the USGS's 94 minutes, give or take 10. The pointer climbs a minute every second, and the simulated eruption that resets it comes at a random minute inside that window. The bands are a design choice.",
    sources: [
      { name: "US National Park Service: Old Faithful Geyser", url: "https://www.nps.gov/articles/old-faithful-geyser.htm" },
      { name: "USGS: Old Faithful, a Yellowstone icon", url: "https://www.usgs.gov/center-news/story-a-yellowstone-icon-old-faithful-geyser" },
    ],
  },
  "realtime-thermometer": {
    copy: { caption: "A day on Mars at Gale crater", source: ["NASA JPL", "Centro de Astrobiología"], suffix: " °C", range: { min: -90, max: 10 } },
    data: {
      live: "Time-lapse, simplified",
      low: -70,
      high: 0,
      /** One Martian day in 48 ticks of a second. */
      period: 48,
      facts: [
        ["Usual high, early afternoon", "about 0 °C"],
        ["Usual low, before dawn", "about −70 °C"],
        ["Warmest early reading", "6 °C"],
        ["Length of a Martian day", "24 h 40 min"],
      ],
    },
    note: "Curiosity's first months at Gale crater, August 2012 to February 2013. The level swings between the usual low and high once each Martian day, in 48 seconds. A smooth wave simplifies the real daily curve.",
    sources: [
      { name: "NASA JPL: steady temperatures at Gale crater", url: "https://www.jpl.nasa.gov/images/pia16913-steady-temperatures-at-mars-gale-crater/" },
      { name: "CBS News (Space.com): weather on Mars surprisingly warm", url: "https://www.cbsnews.com/news/weather-on-mars-surprisingly-warm-rover-finds" },
    ],
  },
  "realtime-bulb": {
    copy: { caption: "Northern lights alert", source: ["NOAA SWPC", "GFZ Potsdam"], prefix: "Kp ", range: { min: 0, max: 9 } },
    data: {
      live: "Live values simulated",
      walk: { name: "Kp index", start: 3, min: 1, max: 7, step: 1 },
      bands: [
        { min: 0, max: 4, label: "Quiet", hue: 3 },
        { min: 4, max: 5, label: "Active", hue: 1 },
        { min: 5, max: 9, label: "Storm: aurora far from the poles", hue: 0 },
      ],
    },
    note: "Kp runs from 0 to 9 and is worked out every three hours from 13 observatories. At 5 or more NOAA calls it a geomagnetic storm, and the northern lights reach farther from the poles. Here the value moves at random every second.",
    sources: [
      { name: "NOAA SWPC: the planetary K-index", url: "https://www.spaceweather.gov/products/planetary-k-index" },
      { name: "NOAA SWPC: space weather scales", url: "https://www.spaceweather.gov/noaa-scales-explanation" },
      { name: "GFZ Potsdam: about the Kp index", url: "https://kp.gfz.de/en/about-kp" },
      { name: "International Service of Geomagnetic Indices: Kp", url: "https://isgi.unistra.fr/indices_kp.php" },
    ],
  },
  "realtime-cylinder": {
    copy: { caption: "The world's highest tides, at Burntcoat Head", source: ["Guinness World Records", "Burntcoat Head Park"], suffix: " m", range: { min: 0, max: 16 } },
    data: {
      live: "Time-lapse, simplified",
      range: 14.5,
      /** One tide, 12 hours 25 minutes, in quarter hours: one each second. */
      period: 49.68,
      facts: [
        ["Mean spring tide range", "14.5 m"],
        ["Largest range recorded", "16.3 m"],
        ["Time between high tides", "12 h 25 min"],
      ],
    },
    note: "Burntcoat Head, in Nova Scotia's Minas Basin, has the greatest mean spring tide range on Earth. The level is measured from low water and rises and falls once every 12 hours 25 minutes, here 15 minutes a second. A smooth wave simplifies the real tide.",
    sources: [
      { name: "Guinness World Records: highest tide, average", url: "https://www.guinnessworldrecords.com/world-records/73813-highest-tide-average" },
      { name: "Burntcoat Head Park: about the park", url: "https://www.burntcoatheadpark.ca/about-us/" },
      { name: "Burntcoat Head Park: tides", url: "https://www.burntcoatheadpark.ca/tides/" },
      { name: "NOAA: tides and the lunar day", url: "https://oceanservice.noaa.gov/education/tutorial_tides/tides05_lunarday.html" },
    ],
  },
} satisfies Record<string, Real>;
