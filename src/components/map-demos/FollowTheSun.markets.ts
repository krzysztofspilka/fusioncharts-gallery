/**
 * The twelve exchanges on the map and their regular trading sessions, in local time.
 *
 * Session hours were written from memory of each exchange's published timetable and must be
 * checked against the exchange's own site before release: hours change (Tokyo moved its close
 * to 15:30 on 5 November 2024) and some exchanges shift with daylight saving elsewhere.
 * Auctions, pre-market, half days and public holidays are left out. Index levels, moves and
 * volumes in the demo are simulated.
 */

export interface Exchange {
  id: string;
  /** City shown on the map. */
  city: string;
  /** Exchange name. */
  name: string;
  /** Map entity of the country it sits in. */
  country: string;
  lat: number;
  lon: number;
  zone: string;
  /** Regular sessions as [open, close] in local minutes after midnight. Two sessions mean a lunch break. */
  sessions: [number, number][];
  /** Trading weekdays, 0 is Sunday. */
  days: number[];
  /** Simulated index level the demo starts from. */
  level: number;
  /** Simulated daily volatility of the main index, as a fraction. */
  vol: number;
  /** Where the map label sits relative to the marker. */
  labelPos: "left" | "right" | "top" | "bottom";
}

const h = (hours: number, minutes = 0) => hours * 60 + minutes;
const MON_FRI = [1, 2, 3, 4, 5];

/** In the order the trading day reaches them in December. */
export const EXCHANGES: Exchange[] = [
  {
    id: "syd",
    city: "Sydney",
    name: "Australian Securities Exchange",
    country: "175",
    lat: -33.87,
    lon: 151.21,
    zone: "Australia/Sydney",
    sessions: [[h(10), h(16)]],
    days: MON_FRI,
    level: 2860,
    vol: 0.008,
    labelPos: "right",
  },
  {
    id: "tyo",
    city: "Tokyo",
    name: "Tokyo Stock Exchange",
    country: "107",
    lat: 35.68,
    lon: 139.77,
    zone: "Asia/Tokyo",
    sessions: [
      [h(9), h(11, 30)],
      [h(12, 30), h(15, 30)],
    ],
    days: MON_FRI,
    level: 4120,
    vol: 0.011,
    labelPos: "right",
  },
  {
    id: "sin",
    city: "Singapore",
    name: "Singapore Exchange",
    country: "119",
    lat: 1.28,
    lon: 103.85,
    zone: "Asia/Singapore",
    sessions: [[h(9), h(17)]],
    days: MON_FRI,
    level: 1730,
    vol: 0.007,
    labelPos: "bottom",
  },
  {
    id: "sha",
    city: "Shanghai",
    name: "Shanghai Stock Exchange",
    country: "101",
    lat: 31.23,
    lon: 121.47,
    zone: "Asia/Shanghai",
    sessions: [
      [h(9, 30), h(11, 30)],
      [h(13), h(15)],
    ],
    days: MON_FRI,
    level: 3310,
    vol: 0.012,
    labelPos: "top",
  },
  {
    id: "hkg",
    city: "Hong Kong",
    name: "Hong Kong Exchanges and Clearing",
    country: "101",
    lat: 22.28,
    lon: 114.16,
    zone: "Asia/Hong_Kong",
    sessions: [
      [h(9, 30), h(12)],
      [h(13), h(16)],
    ],
    days: MON_FRI,
    level: 2540,
    vol: 0.013,
    labelPos: "left",
  },
  {
    id: "bom",
    city: "Mumbai",
    name: "National Stock Exchange of India",
    country: "104",
    lat: 18.93,
    lon: 72.83,
    zone: "Asia/Kolkata",
    sessions: [[h(9, 15), h(15, 30)]],
    days: MON_FRI,
    level: 5280,
    vol: 0.009,
    labelPos: "bottom",
  },
  {
    id: "ruh",
    city: "Riyadh",
    name: "Saudi Exchange",
    country: "198",
    lat: 24.71,
    lon: 46.68,
    zone: "Asia/Riyadh",
    sessions: [[h(10), h(15)]],
    days: [0, 1, 2, 3, 4],
    level: 1990,
    vol: 0.008,
    labelPos: "left",
  },
  {
    id: "jnb",
    city: "Johannesburg",
    name: "Johannesburg Stock Exchange",
    country: "80",
    lat: -26.2,
    lon: 28.05,
    zone: "Africa/Johannesburg",
    sessions: [[h(9), h(17)]],
    days: MON_FRI,
    level: 3640,
    vol: 0.009,
    labelPos: "right",
  },
  {
    id: "fra",
    city: "Frankfurt",
    name: "Frankfurt Stock Exchange",
    country: "142",
    lat: 50.11,
    lon: 8.68,
    zone: "Europe/Berlin",
    sessions: [[h(9), h(17, 30)]],
    days: MON_FRI,
    level: 4470,
    vol: 0.01,
    labelPos: "right",
  },
  {
    id: "lon",
    city: "London",
    name: "London Stock Exchange",
    country: "170",
    lat: 51.51,
    lon: -0.13,
    zone: "Europe/London",
    sessions: [[h(8), h(16, 30)]],
    days: MON_FRI,
    level: 3080,
    vol: 0.008,
    labelPos: "left",
  },
  {
    id: "gru",
    city: "São Paulo",
    name: "B3",
    country: "27",
    lat: -23.55,
    lon: -46.63,
    zone: "America/Sao_Paulo",
    // B3 moves its close by an hour when the US changes its clocks; check B3's own timetable.
    sessions: [[h(10), h(17)]],
    days: MON_FRI,
    level: 2210,
    vol: 0.012,
    labelPos: "right",
  },
  {
    id: "nyc",
    city: "New York",
    name: "New York Stock Exchange",
    country: "23",
    lat: 40.71,
    lon: -74.0,
    zone: "America/New_York",
    sessions: [[h(9, 30), h(16)]],
    days: MON_FRI,
    level: 6150,
    vol: 0.009,
    labelPos: "left",
  },
];

export const EXCHANGE_BY_ID = new Map(EXCHANGES.map((e) => [e.id, e]));

/** Entities that follow an exchange's session instead of plain office hours. */
export const COUNTRY_EXCHANGE = new Map<string, Exchange>(
  ["syd", "tyo", "sin", "sha", "bom", "ruh", "jnb", "fra", "lon", "gru", "nyc"].map((id) => {
    const e = EXCHANGE_BY_ID.get(id)!;
    return [e.country, e];
  }),
);

/**
 * Session handovers: each line runs from an exchange to one that opens after it, so the
 * trading day can be followed west. A line pulses when the exchange at its end opens.
 */
export const HANDOVERS: [from: string, to: string][] = [
  ["syd", "tyo"],
  ["tyo", "sin"],
  ["tyo", "sha"],
  ["tyo", "hkg"],
  ["sin", "bom"],
  ["bom", "ruh"],
  ["bom", "jnb"],
  ["ruh", "fra"],
  ["fra", "lon"],
  ["lon", "gru"],
  ["lon", "nyc"],
];
