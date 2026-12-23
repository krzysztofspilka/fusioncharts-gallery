import type { Real } from "@/lib/real-data/types";

/**
 * Real data for the globes and world maps of the Custom group, keyed by slug. Only the lazy `globe` builders import
 * it, so it stays out of every other page. Every number and source comes from `docs/real-world-data/custom.md`, where
 * the notes explain each choice.
 */

/** Each country's share of electricity from renewables, in percent, keyed by its name in the world-atlas file. */
interface RenewableShares {
  year: number;
  /** Shares that both sources put in the same 20-point step. */
  shares: Readonly<Record<string, number>>;
  /** Countries the two sources put in different steps, or only one covers: Ember's share, then IRENA's, null where missing. */
  differ: Readonly<Record<string, readonly [number | null, number | null]>>;
}

/** The facts the dots of the dotted globe stand for. */
interface LandShare {
  earthKm2: number;
  oceanKm2: number;
  landKm2: number;
  /** Land's share of Earth's surface, in percent. */
  landShare: number;
}

/** One leg of a flight: its airports, its take-off date in UTC, its flight time and the distance flown. */
interface Leg {
  leg: number;
  from: string;
  fromLon: number;
  fromLat: number;
  to: string;
  toLon: number;
  toLat: number;
  start: string;
  /** Flight time as hours and minutes, such as "13:01". */
  time: string;
  hours: number;
  km: number;
}

interface Museum {
  name: string;
  lon: number;
  lat: number;
  region: "Europe" | "Asia" | "Americas";
  /** Visitors in the year, in millions. */
  visitors: number;
}

interface Tower {
  city: string;
  /** The building's name, or null where it carries a company's name. */
  building: string | null;
  lon: number;
  lat: number;
  /** Height to the architectural top, in metres. */
  height: number;
}

/** The moment a day and night drawing shows, and how deep below the horizon each twilight layer ends. */
interface SunMoment {
  /** The moment in UTC, as an ISO time. */
  at: string;
  name: string;
  /** Degrees below the horizon where each layer starts: sunset, then civil, nautical and astronomical twilight. */
  depths: readonly number[];
}

interface DaylightBand {
  name: string;
  /** The southern edge, included. */
  fromLat: number;
  /** The northern edge, left out. */
  toLat: number;
}

interface Daylight {
  date: string;
  bands: readonly DaylightBand[];
  /** Where the sun stops setting. */
  midnightSunFromLat: number;
  /** Day length in a few cities, as the almanacs give it. */
  cities: readonly { name: string; lat: number; dayLength: string }[];
}

interface Areas {
  areas: readonly { name: string; km2: number }[];
  /** How much Mercator enlarges areas at a latitude, compared with the equator: the secant of the latitude, squared. */
  mercatorScale: readonly { lat: number; scale: number }[];
}

const choroplethGlobe: Real<RenewableShares> = {
  copy: { caption: "Share of electricity from renewables, 2024", source: ["Ember", "IRENA"], suffix: "%" },
  data: {
    year: 2024,
    shares: {
      Afghanistan: 92.2, Albania: 100, Algeria: 1, Angola: 74.1, Argentina: 34.3, Armenia: 29.7, Australia: 35.8, Austria: 86.2,
      Azerbaijan: 12.9, Bahamas: 2.1, Bangladesh: 2.3, Belarus: 3.2, Belgium: 35.2, Benin: 19.2, Bhutan: 100, Bolivia: 34,
      Botswana: 1.9, Brazil: 88, Brunei: 0.2, Bulgaria: 29.9, "Burkina Faso": 28.7, Cameroon: 74.1, Canada: 64.2, Chad: 19.6,
      Chile: 70, China: 33.2, Colombia: 61.2, "Costa Rica": 89.4, Croatia: 73.4, Cuba: 5.7, Cyprus: 23.8, Czechia: 16.9,
      "Côte d'Ivoire": 30.4, "Dem. Rep. Congo": 100, Denmark: 89.2, Djibouti: 71.7, Ecuador: 72.5, Egypt: 12, "Eq. Guinea": 27.1,
      Eritrea: 16, Estonia: 55.7, Ethiopia: 100, Finland: 55.8, France: 27.5, Gabon: 35.6, Gambia: 10.7, Georgia: 80.5,
      Germany: 58.3, Ghana: 37.4, Greece: 49.2, Guatemala: 68.6, "Guinea-Bissau": 7, Guyana: 5.2, Haiti: 36.5, Honduras: 55.4,
      Hungary: 31.4, Iceland: 100, Indonesia: 14.8, Iran: 5.5, Iraq: 1.7, Ireland: 46.5, Israel: 13.8, Italy: 50.2,
      Jamaica: 14.8, Japan: 22.8, Jordan: 30.3, Kazakhstan: 15, Kenya: 92, Kosovo: 8.8, Kuwait: 2.2, Kyrgyzstan: 88.8,
      Laos: 76.7, Latvia: 73.5, Lesotho: 99.7, Libya: 2.7, Madagascar: 48.3, Mauritania: 25.6, Mexico: 19.7, Moldova: 14.4,
      Mongolia: 10.9, Montenegro: 59.7, Morocco: 26.5, Mozambique: 83.7, Namibia: 98, Nepal: 100, Netherlands: 50.7,
      "New Caledonia": 27.9, "New Zealand": 86, Nicaragua: 63.2, Niger: 13.6, Nigeria: 28.3, "North Korea": 63.4, Norway: 98.6,
      Oman: 7.7, Pakistan: 41.2, Palestine: 43, Panama: 68.7, "Papua New Guinea": 24.3, Paraguay: 100, Philippines: 23.5,
      Poland: 31.1, "Puerto Rico": 6.8, Qatar: 4, Romania: 46.5, Russia: 18.1, Rwanda: 49.6, "S. Sudan": 7.6,
      "Saudi Arabia": 2.6, Serbia: 32.3, Slovakia: 24.1, Slovenia: 41.1, "Solomon Is.": 13.1, "South Korea": 10.5, Spain: 57.3,
      "Sri Lanka": 51.7, Sweden: 69.4, Switzerland: 67.5, Syria: 10.7, Taiwan: 11.1, Tajikistan: 94.6, Tanzania: 36.9,
      Thailand: 21.8, "Trinidad and Tobago": 0.4, Tunisia: 6.3, Turkey: 45.6, Turkmenistan: 0.1, Uganda: 97.2,
      "United Arab Emirates": 8.6, "United Kingdom": 50.7, "United States of America": 24.1, Uruguay: 98.9, Uzbekistan: 16.1,
      Venezuela: 91.1, Vietnam: 43.6, Yemen: 17.8, Zambia: 87.6, Zimbabwe: 58.8, eSwatini: 96.8,
    },
    differ: {
      Belize: [87.6, 77.3], "Bosnia and Herz.": [40.3, 38.4], Burundi: [76.9, 97.3], Cambodia: [35.7, 46.5],
      "Central African Rep.": [null, 97.5], Congo: [20.9, 40.7], "Dominican Rep.": [22.8, 18.4], "El Salvador": [92.1, 69],
      "Falkland Is.": [null, 24.8], Fiji: [64.2, 54.1], Greenland: [83.4, 77], Guinea: [75.6, 97.9], India: [20.2, 19.1],
      Lebanon: [43.3, 20.6], Liberia: [56, 73.7], Lithuania: [84.3, 78.2], Luxembourg: [91.1, 50.1], Macedonia: [40.5, 39.4],
      Malawi: [96.1, 79], Malaysia: [19.8, 21], Mali: [20.1, 58.7], Myanmar: [50.4, 39.8], Peru: [60.7, 59.5],
      Portugal: [85.2, 79], Senegal: [25.2, 11.5], "Sierra Leone": [96.6, 51.1], Somalia: [39.6, 13.6],
      "South Africa": [12.5, 23], Sudan: [80, 61], Suriname: [53.2, 61.3], "Timor-Leste": [null, 0], Togo: [42.7, 26.4],
      Ukraine: [null, 18.2], Vanuatu: [null, 22.7],
    },
  },
  note: "Only countries that Ember and IRENA put in the same step are coloured, with Ember's share. Costa Rica uses IRENA's figure, as Ember's looks out of date.",
  sources: [
    { name: "Ember: Yearly electricity data", url: "https://ember-energy.org/data/yearly-electricity-data/" },
    { name: "Ember: Global yearly generation file", url: "https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv" },
    {
      name: "IRENA: Renewable share of electricity generation",
      url: "https://pxweb.irena.org/pxweb/en/IRENASTAT/IRENASTAT__Power%20Capacity%20and%20Generation/RE-SHARE_2026_H2_PX.px/",
    },
    { name: "Statistics Norway: Record power output in 2024", url: "https://www.ssb.no/energi-og-industri/energi/statistikk/elektrisitet/artikler/rekordhoy-stromproduksjon-i-2024" },
    { name: "Destatis: Renewables' share of Germany's power in 2024", url: "https://www.destatis.de/DE/Presse/Pressemitteilungen/2025/03/PD25_091_43312.html" },
    {
      name: "Delfino: Costa Rica's renewable power in 2024",
      url: "https://www.delfino.cr/2025/02/generacion-electrica-renovable-cayo-en-2024-por-debajo-del-90-por-primera-vez-en-10-anos",
    },
  ],
};

const dottedGlobe: Real<LandShare> = {
  copy: { caption: "Land covers 29% of Earth: 1,455 of 5,000 dots", source: ["NOAA", "CIA World Factbook"] },
  data: { earthKm2: 510072000, oceanKm2: 361900000, landKm2: 148172000, landShare: 29.05 },
  note: "Each dot stands for an equal patch of the globe, about 102,000 km², roughly the size of Iceland. The map's shapes are simplified, so the dots match the real share closely rather than exactly.",
  sources: [
    { name: "CIA World Factbook: World (mirror)", url: "https://raw.githubusercontent.com/factbook/factbook.json/master/world/xx.json" },
    { name: "CIA: The World Factbook", url: "https://www.cia.gov/the-world-factbook/countries/world/" },
    { name: "NOAA NCEI: World ocean volumes", url: "https://www.ncei.noaa.gov/sites/default/files/2023-01/World%20Ocean%20Volumes.pdf" },
    { name: "NASA: Earth fact sheet", url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html" },
    { name: "USGS: How much water is there on Earth?", url: "https://www.usgs.gov/special-topics/water-science-school/science/how-much-water-there-earth" },
    { name: "world-atlas: Natural Earth's shapes", url: "https://github.com/topojson/world-atlas" },
    { name: "Natural Earth: 1:110m countries", url: "https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/" },
    { name: "CIA World Factbook: Iceland (mirror)", url: "https://raw.githubusercontent.com/factbook/factbook.json/master/europe/ic.json" },
    { name: "Visit Iceland: Iceland in numbers", url: "https://visiticeland.com/article/iceland-in-numbers" },
  ],
};

const flightArcs: Real<{ legs: readonly Leg[] }> = {
  copy: { caption: "Around the world on solar power alone", source: ["FAI", "BBC"] },
  data: {
    legs: [
      { leg: 1, from: "Abu Dhabi", fromLon: 54.46, fromLat: 24.43, to: "Muscat", toLon: 58.29, toLat: 23.6, start: "2015-03-09", time: "13:01", hours: 13, km: 772 },
      { leg: 2, from: "Muscat", fromLon: 58.29, fromLat: 23.6, to: "Ahmedabad", toLon: 72.63, toLat: 23.08, start: "2015-03-10", time: "15:20", hours: 15.3, km: 1593 },
      { leg: 3, from: "Ahmedabad", fromLon: 72.63, fromLat: 23.08, to: "Varanasi", toLon: 82.86, toLat: 25.45, start: "2015-03-18", time: "13:15", hours: 13.3, km: 1170 },
      { leg: 4, from: "Varanasi", fromLon: 82.86, fromLat: 25.45, to: "Mandalay", toLon: 95.98, toLat: 21.7, start: "2015-03-18", time: "13:29", hours: 13.5, km: 1536 },
      { leg: 5, from: "Mandalay", fromLon: 95.98, fromLat: 21.7, to: "Chongqing", toLon: 106.65, toLat: 29.71, start: "2015-03-29", time: "20:29", hours: 20.5, km: 1636 },
      { leg: 6, from: "Chongqing", fromLon: 106.65, fromLat: 29.71, to: "Nanjing", toLon: 118.87, toLat: 31.74, start: "2015-04-20", time: "17:22", hours: 17.4, km: 1384 },
      { leg: 7, from: "Nanjing", fromLon: 118.87, fromLat: 31.74, to: "Nagoya", toLon: 136.92, toLat: 35.26, start: "2015-05-30", time: "44:09", hours: 44.2, km: 2942 },
      { leg: 8, from: "Nagoya", fromLon: 136.92, fromLat: 35.26, to: "Kalaeloa", toLon: -158.07, toLat: 21.31, start: "2015-06-28", time: "117:52", hours: 117.9, km: 8924 },
      { leg: 9, from: "Kalaeloa", fromLon: -158.07, fromLat: 21.31, to: "Mountain View", toLon: -122.05, toLat: 37.42, start: "2016-04-21", time: "62:29", hours: 62.5, km: 4523 },
      { leg: 10, from: "Mountain View", fromLon: -122.05, fromLat: 37.42, to: "Phoenix", toLon: -112.38, toLat: 33.42, start: "2016-05-02", time: "15:52", hours: 15.9, km: 1199 },
      { leg: 11, from: "Phoenix", fromLon: -112.38, fromLat: 33.42, to: "Tulsa", toLon: -95.89, toLat: 36.2, start: "2016-05-12", time: "18:10", hours: 18.2, km: 1570 },
      { leg: 12, from: "Tulsa", fromLon: -95.89, fromLat: 36.2, to: "Dayton", toLon: -84.22, toLat: 39.9, start: "2016-05-21", time: "16:34", hours: 16.6, km: 1113 },
      { leg: 13, from: "Dayton", fromLon: -84.22, fromLat: 39.9, to: "Lehigh Valley", toLon: -75.44, toLat: 40.65, start: "2016-05-25", time: "16:49", hours: 16.8, km: 1044 },
      { leg: 14, from: "Lehigh Valley", fromLon: -75.44, fromLat: 40.65, to: "New York", toLon: -73.78, toLat: 40.64, start: "2016-06-11", time: "4:41", hours: 4.7, km: 265 },
      { leg: 15, from: "New York", fromLon: -73.78, fromLat: 40.64, to: "Seville", toLon: -5.89, toLat: 37.42, start: "2016-06-20", time: "71:08", hours: 71.1, km: 6765 },
      { leg: 16, from: "Seville", fromLon: -5.89, fromLat: 37.42, to: "Cairo", toLon: 31.4, toLat: 30.11, start: "2016-07-11", time: "48:50", hours: 48.8, km: 3745 },
      { leg: 17, from: "Cairo", fromLon: 31.4, fromLat: 30.11, to: "Abu Dhabi", toLon: 54.46, toLat: 24.43, start: "2016-07-23", time: "48:37", hours: 48.6, km: 2694 },
    ],
  },
  note: "Distances are those flown, often far longer than the direct route. For legs 10 and 17 the FAI's table gives other distances, but Solar Impulse and NPR agree with the BBC.",
  sources: [
    {
      name: "FAI: First round-the-world solar flight",
      url: "https://www-2025.fai.org/news/done-solar-impulse-2-completes-first-round-world-solar-flight-and-writes-aviation-history",
    },
    { name: "BBC, in The Daily Star: The 17 legs", url: "https://www.thedailystar.net/node/1259650" },
    { name: "Gulf News: Timeline of the flight", url: "https://gulfnews.com/uae/environment/timeline-of-solar-impulse-2-1.1868553" },
    { name: "Solar Impulse: The adventure", url: "https://aroundtheworld.solarimpulse.com/adventure" },
    { name: "Solar Impulse: Flight paths", url: "https://aroundtheworld.solarimpulse.com/files/flight_paths.json" },
    { name: "Solar Impulse: Leg 10, San Francisco to Phoenix", url: "https://aroundtheworld.solarimpulse.com/leg-10-from-San_Francisco-to-Phoenix" },
    { name: "Solar Impulse: Leg 17, Cairo to Abu Dhabi", url: "https://aroundtheworld.solarimpulse.com/leg-17-from-Cairo-to-Abu_Dhabi" },
    { name: "NPR, in KQED: Landing in Phoenix", url: "https://www.kqed.org/science/674802/solar-airplane-lands-in-phoenix-after-flight-from-silicon-valley" },
    { name: "NPR, in WVTF: The trip around the world is complete", url: "https://www.wvtf.org/2016-07-26/sun-powered-airplane-completes-historic-trip-around-the-world" },
    { name: "OurAirports: Airport data", url: "https://davidmegginson.github.io/ourairports-data/airports.csv" },
    { name: "FAI: Leg 6 from Chongqing", url: "https://www-2025.fai.org/node/53023" },
    { name: "AOPA: Landing in California", url: "https://www.aopa.org/news-and-media/all-news/2016/april/25/solar-impulse-in-california" },
    { name: "AOPA: Landing in Phoenix", url: "https://www.aopa.org/news-and-media/all-news/2016/may/03/solar-impulse-lands-in-phoenix" },
    { name: "CBS News: Landing in New York", url: "https://www.cbsnews.com/news/solar-impulse-2-airplane-sun-lands-new-york-city/" },
    { name: "IBTimes: Landing in Abu Dhabi", url: "https://ibtimes.com/solar-impulse-2-successfully-completes-round-world-trip-sun-powered-plane-lands-abu-2394808" },
    { name: "Swissinfo: The longest leg", url: "https://www.swissinfo.ch/eng/sci-tech/record-breaker_swiss-solar-plane-ends-round-the-world-tour/41329902" },
  ],
};

const bubbles: Real<{ regions: readonly Museum["region"][]; museums: readonly Museum[] }> = {
  copy: { caption: "The world's most-visited art museums in 2025", source: ["The Art Newspaper", "museum reports"], suffix: " million" },
  data: {
    regions: ["Europe", "Asia", "Americas"],
    museums: [
      { name: "Louvre, Paris", lon: 2.34, lat: 48.86, region: "Europe", visitors: 9.046 },
      { name: "Shanghai Museum, Shanghai", lon: 121.47, lat: 31.23, region: "Asia", visitors: 7.028 },
      { name: "Vatican Museums, Vatican City", lon: 12.45, lat: 41.91, region: "Europe", visitors: 6.934 },
      { name: "National Museum of Korea, Seoul", lon: 126.98, lat: 37.52, region: "Asia", visitors: 6.507 },
      { name: "British Museum, London", lon: -0.13, lat: 51.52, region: "Europe", visitors: 6.44 },
      { name: "The Met, New York", lon: -73.96, lat: 40.78, region: "Americas", visitors: 5.984 },
      { name: "National Museum of Anthropology, Mexico City", lon: -99.19, lat: 19.43, region: "Americas", visitors: 5.049 },
      { name: "Prado, Madrid", lon: -3.69, lat: 40.41, region: "Europe", visitors: 3.513 },
      { name: "National Palace Museum, Taipei", lon: 121.55, lat: 25.1, region: "Asia", visitors: 2.427 },
      { name: "National Museum of Scotland, Edinburgh", lon: -3.19, lat: 55.95, region: "Europe", visitors: 2.318 },
      { name: "Rijksmuseum, Amsterdam", lon: 4.89, lat: 52.36, region: "Europe", visitors: 2.3 },
      { name: "Louvre Abu Dhabi", lon: 54.4, lat: 24.53, region: "Asia", visitors: 1.424 },
    ],
  },
  note: "Shanghai Museum counts its two sites together, and The Met its main building only.",
  sources: [
    {
      name: "The Art Newspaper: The 100 most-visited museums in 2025",
      url: "https://www.theartnewspaper.com/2026/03/31/exclusive-the-worlds-100-most-visited-museums-in-2025-new-museums-a-big-hit-with-visitors",
    },
    { name: "Wikipedia: List of most-visited art museums", url: "https://en.wikipedia.org/wiki/List_of_most-visited_art_museums" },
    { name: "Travel Extra: TEA museum index 2026", url: "https://www.travelextra.ie/tea-index-2026/" },
    { name: "Prensa: The Louvre in 2025", url: "https://www.prensa.com/status-k/el-louvre-tuvo-9-millones-de-visitas-en-2025-e-inicia-2026-con-apertura-parcial-por-paros/" },
    {
      name: "ICOM UK: ALVA visitor numbers for 2025",
      url: "https://uk.icom.museum/alva-announces-visitor-numbers-in-2025-to-the-uks-most-popular-attractions-saw-a-rise-of-2-natural-history-museum-is-the-most-visited-attraction-in-the-uk/",
    },
    { name: "Glasgow Life: ALVA visitor numbers for 2025", url: "https://www.glasgowlife.org.uk/news/alva-announces-2-rise-in-visitor-numbers-to-uks-most-popular-attractions-in-2025" },
    { name: "Asia Economy: National Museum of Korea in 2025", url: "https://view.asiae.co.kr/en/article/2026010215525267570" },
    { name: "Tencent News: Shanghai's museums in 2025", url: "https://news.qq.com/rain/a/20260520A02QKL00" },
    { name: "INAH: Bulletin 6, 2026", url: "https://www.inah.gob.mx/images/boletines/2026/6/Boletin%206.pdf" },
    { name: "La Moncloa: Museum visitors in 2025", url: "https://www.lamoncloa.gob.es/lang/en/gobierno/news/paginas/2026/20260102-museum-visitors.aspx" },
    { name: "United Daily News: National Palace Museum in 2025", url: "https://udn.com/news/story/7266/9224681" },
    { name: "Rijksmuseum: The Rijksmuseum in 2025", url: "https://www.rijksmuseum.nl/en/press/press-releases/the-rijksmuseum-in-2025" },
    {
      name: "Abu Dhabi Media Office: Culture and tourism in 2025",
      url: "https://www.mediaoffice.abudhabi/en/tourism/abu-dhabis-culture-and-tourism-sectors-delivered-strong-growth-in-2025-with-26m-visitors/",
    },
  ],
};

const columns: Real<{ towers: readonly Tower[] }> = {
  copy: { caption: "The tallest building in 13 cities, in metres", source: ["CTBUH", "Skyscraper Museum"], suffix: " m" },
  data: {
    towers: [
      { city: "Dubai", building: "Burj Khalifa", lon: 55.27, lat: 25.2, height: 828 },
      { city: "Mecca", building: "Makkah Royal Clock Tower", lon: 39.83, lat: 21.42, height: 601 },
      { city: "St Petersburg", building: "Lakhta Center", lon: 30.18, lat: 59.99, height: 462 },
      { city: "Kuwait City", building: "Al Hamra Tower", lon: 47.99, lat: 29.38, height: 413 },
      { city: "New Administrative Capital, Egypt", building: "Iconic Tower", lon: 31.73, lat: 30.02, height: 394 },
      { city: "Riyadh", building: null, lon: 46.64, lat: 24.76, height: 385 },
      { city: "Moscow", building: "Federation Tower", lon: 37.54, lat: 55.75, height: 374 },
      { city: "Istanbul", building: "Central Bank of the Republic of Türkiye tower", lon: 29.11, lat: 40.99, height: 354 },
      { city: "Warsaw", building: null, lon: 21, lat: 52.23, height: 310 },
      { city: "London", building: "The Shard", lon: -0.09, lat: 51.5, height: 306 },
      { city: "Madrid", building: "Torre de Cristal", lon: -3.69, lat: 40.48, height: 249 },
      { city: "Nairobi", building: null, lon: 36.81, lat: -1.3, height: 200 },
      { city: "Lagos", building: null, lon: 3.39, lat: 6.45, height: 160 },
    ],
  },
  note: "Heights run to the architectural top, which counts spires but not antennas. Buildings named after a company are labelled by city only.",
  sources: [
    { name: "CTBUH: Burj Khalifa", url: "https://www.skyscrapercenter.com/building/burj-khalifa/3" },
    { name: "Guinness World Records: Burj Khalifa", url: "https://www.guinnessworldrecords.com/records/hall-of-fame/burj-khalifa-tallest-building-in-the-world" },
    { name: "CTBUH: Makkah Royal Clock Tower", url: "https://www.skyscrapercenter.com/building/makkah-royal-clock-tower/84" },
    { name: "Skyscraper Museum: Makkah Royal Clock Tower", url: "https://skyscraper.org/supertall/building/makkah-royal-clock-tower/" },
    { name: "CTBUH: Lakhta Center", url: "https://www.skyscrapercenter.com/building/lakhta-center/12575" },
    { name: "Skyscraper Museum: Lakhta Center", url: "https://skyscraper.org/supertall/building/lakhta-center/" },
    { name: "CTBUH: Al Hamra Tower", url: "https://www.skyscrapercenter.com/building/al-hamra-tower/208" },
    { name: "Skyscraper Museum: Al Hamra Tower", url: "https://skyscraper.org/supertall/?p=4999" },
    { name: "CTBUH: Iconic Tower", url: "https://www.skyscrapercenter.com/building/iconic-tower/34420" },
    { name: "Construction Kenya: Iconic Tower", url: "https://www.constructionkenya.com/?p=10132" },
    { name: "CTBUH: Riyadh's tallest", url: "https://www.skyscrapercenter.com/building/pif-tower/8774" },
    { name: "Skyscraper Museum: Riyadh's tallest", url: "https://skyscraper.org/supertall/building/pif-tower/" },
    { name: "CTBUH: Federation Tower", url: "https://www.skyscrapercenter.com/building/federation-tower/118" },
    { name: "Thornton Tomasetti: Federation Tower", url: "https://www.thorntontomasetti.com/project/federation-tower-complex" },
    { name: "CTBUH: Istanbul's tallest", url: "https://www.skyscrapercenter.com/building/central-bank-of-the-republic-of-turkiye/41146" },
    { name: "DHA: Istanbul's 353-metre tower", url: "https://www.dha.com.tr/foto-galeri/atasehirdeki-353-metrelik-merkez-bankasi-binasinda-40-dagcinin-zorlu-mesaisi-2309008" },
    { name: "CTBUH: Warsaw's tallest", url: "https://www.skyscrapercenter.com/building/varso-tower/22631" },
    { name: "New Atlas: Warsaw's tallest", url: "https://newatlas.com/architecture/varso-tower-foster-partners" },
    { name: "CTBUH: The Shard", url: "https://www.skyscrapercenter.com/building/the-shard/451" },
    { name: "The Shard: About", url: "https://www.the-shard.com/about/" },
    { name: "CTBUH: Torre de Cristal", url: "https://www.skyscrapercenter.com/building/torre-de-cristal/893" },
    { name: "Arquitectura Viva: Torre de Cristal", url: "https://arquitecturaviva.com/obras/torre-de-cristal-madrid" },
    { name: "CTBUH: Nairobi's tallest", url: "https://www.skyscrapercenter.com/building/britam-tower/16432" },
    { name: "Construction Kenya: Kenya's tallest", url: "https://www.constructionkenya.com/?p=2807" },
    { name: "CTBUH: Lagos's tallest", url: "https://www.skyscrapercenter.com/building/necom-house/8935" },
    { name: "Pulse Nigeria: Nigeria's tallest", url: "https://www.pulse.ng/story/heres-the-tallest-building-in-nigeria-2024102812130836692" },
    { name: "CTBUH: Moscow's buildings", url: "https://www.skyscrapercenter.com/city/moscow" },
  ],
};

/* Sources the day and night drawings share: the formulas, the twilight limits, the solstices and two Arctic cities. */
const NOAA_FORMULAS = { name: "NOAA: General solar position calculations", url: "https://gml.noaa.gov/grad/solcalc/solareqns.PDF" };
const SPENCER = { name: "Sundial List: Spencer's Fourier series for the sun", url: "https://www.mail-archive.com/sundial@uni-koeln.de/msg01050.html" };
const USNO_TWILIGHT = { name: "USNO: Rise, set and twilight definitions", url: "https://aa.usno.navy.mil/faq/RST_defs" };
const TAD_TWILIGHT = { name: "timeanddate.com: Types of twilight", url: "https://www.timeanddate.com/astronomy/different-types-twilight.html" };
const USNO_SEASONS = { name: "USNO: Seasons in 2026", url: "https://aa.usno.navy.mil/api/seasons?year=2026" };
const TAD_SEASONS = { name: "timeanddate.com: Solstices and equinoxes in 2026", url: "https://www.timeanddate.com/calendar/seasons.html?year=2026&n=1440" };
const ARCTIC_CITIES = [
  { name: "USNO: Tromsø on 21 June 2026", url: "https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=69.6492,18.9553&tz=1" },
  { name: "timeanddate.com: Tromsø in June 2026", url: "https://www.timeanddate.com/sun/norway/tromso?month=6&year=2026" },
  { name: "USNO: Reykjavik on 21 June 2026", url: "https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=64.1466,-21.9426&tz=0" },
  { name: "timeanddate.com: Reykjavik in June 2026", url: "https://www.timeanddate.com/sun/iceland/reykjavik?month=6&year=2026" },
];

const dayAndNightGlobe: Real<SunMoment> = {
  copy: { caption: "December solstice 2026: the sun is overhead at 23.4° S", source: ["NOAA", "USNO"] },
  data: { at: "2026-12-21T20:50:00Z", name: "December solstice", depths: [0, 6, 12, 18] },
  note: "The sun's position comes from NOAA's solar formulas for the moment of the solstice. Each twilight layer marks the sun another 6° below the horizon.",
  sources: [
    NOAA_FORMULAS,
    SPENCER,
    { name: "pvlib: Spencer's declination", url: "https://pvlib-python.readthedocs.io/en/stable/reference/generated/pvlib.solarposition.declination_spencer71.html" },
    USNO_TWILIGHT,
    TAD_TWILIGHT,
    USNO_SEASONS,
    TAD_SEASONS,
  ],
};

const dayAndNightMap: Real<SunMoment> = {
  copy: { caption: "June solstice 2026: midnight sun across the Arctic", source: ["NOAA", "USNO"] },
  data: { at: "2026-06-21T08:24:00Z", name: "June solstice", depths: [0, 6, 12, 18] },
  note: "The sun's position comes from NOAA's solar formulas for the moment of the solstice. North of 66.6° N the sun stays up all day, as the almanacs confirm for Tromsø.",
  sources: [NOAA_FORMULAS, SPENCER, USNO_TWILIGHT, TAD_TWILIGHT, USNO_SEASONS, TAD_SEASONS, ...ARCTIC_CITIES],
};

const pixelMap: Real<Daylight> = {
  copy: { caption: "Hours of daylight on 21 June 2026, the June solstice", source: ["NOAA", "USNO"], suffix: " h" },
  data: {
    date: "2026-06-21",
    bands: [
      { name: "Under 12 h", fromLat: -90, toLat: -2.1 },
      { name: "12 to 14 h", fromLat: -2.1, toLat: 29 },
      { name: "14 to 18 h", fromLat: 29, toLat: 57.4 },
      { name: "18 h or more", fromLat: 57.4, toLat: 90 },
    ],
    midnightSunFromLat: 65.7,
    cities: [
      { name: "Cape Town", lat: -33.9, dayLength: "9 h 54 min" },
      { name: "Singapore", lat: 1.3, dayLength: "12 h 12 min" },
      { name: "London", lat: 51.5, dayLength: "16 h 38 min" },
      { name: "Reykjavik", lat: 64.1, dayLength: "21 h 8 min" },
      { name: "Tromsø", lat: 69.6, dayLength: "24 h" },
    ],
  },
  note: "Day length counts refraction and the size of the sun's disc, as the almanacs do. That is why the 12-hour line falls just south of the equator.",
  sources: [
    NOAA_FORMULAS,
    { name: "University of Bristol: The length of days", url: "https://bristol.ac.uk/media-library/sites/engineering/engineering-mathematics/documents/modelling/student/daylength.pdf" },
    USNO_SEASONS,
    TAD_SEASONS,
    { name: "timeanddate.com: Cape Town in June 2026", url: "https://www.timeanddate.com/sun/south-africa/cape-town?month=6&year=2026" },
    { name: "USNO: Cape Town on 21 June 2026", url: "https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=-33.9249,18.4241&tz=2" },
    { name: "timeanddate.com: Singapore in June 2026", url: "https://www.timeanddate.com/sun/singapore/singapore?month=6&year=2026" },
    { name: "USNO: Singapore on 21 June 2026", url: "https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=1.2897,103.8501&tz=8" },
    { name: "timeanddate.com: London in June 2026", url: "https://www.timeanddate.com/sun/uk/london?month=6&year=2026" },
    { name: "USNO: London on 21 June 2026", url: "https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=51.5074,-0.1278&tz=1&dst=false" },
    ...ARCTIC_CITIES,
  ],
};

const projections: Real<Areas> = {
  copy: { caption: "Africa is 14 times the size of Greenland", source: ["UN Statistics Division", "CIA World Factbook"], suffix: " km²" },
  data: {
    areas: [
      { name: "Greenland", km2: 2166086 },
      { name: "Africa", km2: 30311000 },
    ],
    mercatorScale: [
      { lat: 0, scale: 1 },
      { lat: 60, scale: 4 },
      { lat: 72, scale: 10.5 },
    ],
  },
  note: "Mercator keeps local shapes true but enlarges areas towards the poles, about 10 times at central Greenland. Switch the projection to see Greenland grow.",
  sources: [
    { name: "CIA World Factbook: Greenland (mirror)", url: "https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/gl.json" },
    { name: "National Geographic Kids: Greenland", url: "https://kids.nationalgeographic.com/geography/countries/article/greenland" },
    { name: "UN Statistical Yearbook 62: Surface area", url: "https://unstats.un.org/unsd/publications/statistical-yearbook/files/syb62/T2_Pop.pdf" },
    { name: "Scientific American: Africa is way bigger than you think", url: "https://www.scientificamerican.com/blog/observations/africa-is-way-bigger-than-you-think/" },
    {
      name: "UN Statistical Yearbook 68: Surface area",
      url: "https://data.un.org/legacy/_Docs/SYB/PDFs/SYB68_1_202511_Population,%20Surface%20Area%20and%20Density.pdf",
    },
    { name: "USGS: Map projections, a working manual", url: "https://pubs.usgs.gov/pp/1395/report.pdf" },
    { name: "Plus magazine: Map projections", url: "https://plus.maths.org/content/maths-minute-map-projections" },
  ],
};

export const CUSTOM_GLOBE = {
  "choropleth-globe": choroplethGlobe,
  "dotted-globe": dottedGlobe,
  "globe-with-flight-arcs": flightArcs,
  "globe-with-bubbles": bubbles,
  "globe-with-3d-columns": columns,
  "day-and-night-globe": dayAndNightGlobe,
  "day-and-night-map": dayAndNightMap,
  "pixel-map": pixelMap,
  "world-map-projections": projections,
} satisfies Record<string, Real>;
