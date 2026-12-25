/**
 * Three record journeys around the world, stop by stop, from the sources its entry in `src/lib/map-demos.ts` lists.
 *
 * Times are local, as the sources give them. `utc` is the stop's offset from UTC in hours; Bly's 1889 stops kept local
 * solar time, so hers comes from the longitude. Arrival and departure times drive the animation; the page shows dates,
 * which the sources agree on. Coordinates are city or airfield positions rounded to 0.1°.
 */

export type JourneyId = "bly" | "zeppelin" | "post";
export type Mode = "ship" | "train" | "airship" | "plane";

export interface Stop {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  /** Local arrival, "YYYY-MM-DD HH:MM". None at the start. */
  arrive?: string;
  /** Local departure. None at the finish. */
  depart?: string;
  utc?: number;
  /** A point the route passed over without stopping, used to draw the path. */
  via?: true;
  /** How the traveller reached this stop. */
  mode?: Mode;
  by?: string;
  fact?: string;
}

export interface Journey {
  id: JourneyId;
  name: string;
  short: string;
  year: string;
  /** Who or what went round. */
  traveller: string;
  /** The total time as the record books give it, and rounded for small screens. */
  total: string;
  totalShort: string;
  /** Total distance as the sources give it, km. */
  km: number;
  summary: string;
  stops: Stop[];
}

const BLY: Stop[] = [
  { id: "hoboken", name: "Hoboken", country: "United States", lat: 40.7, lon: -74.0, depart: "1889-11-14 09:40", fact: "She left with one small bag" },
  { id: "southampton", name: "Southampton", country: "United Kingdom", lat: 50.9, lon: -1.4, arrive: "1889-11-22 02:30", depart: "1889-11-22 03:00", mode: "ship", by: "Steamship Augusta Victoria", fact: "Landed by tender in the night and took the mail train" },
  { id: "london", name: "London", country: "United Kingdom", lat: 51.5, lon: -0.1, arrive: "1889-11-22 05:00", depart: "1889-11-22 10:00", mode: "train", by: "Mail train", fact: "Breakfast at Charing Cross, after a day without sleep" },
  { id: "amiens", name: "Amiens", country: "France", lat: 49.9, lon: 2.3, arrive: "1889-11-22 16:00", depart: "1889-11-22 19:00", mode: "train", by: "Train and Channel steamer", fact: "A side trip to meet Jules Verne and his wife" },
  { id: "calais", name: "Calais", country: "France", lat: 51.0, lon: 1.9, arrive: "1889-11-22 23:00", depart: "1889-11-23 01:30", mode: "train", by: "Club train", fact: "Boarded the weekly India Mail to Brindisi" },
  { id: "brindisi", name: "Brindisi", country: "Italy", lat: 40.6, lon: 17.9, arrive: "1889-11-25 01:30", depart: "1889-11-25 03:00", mode: "train", by: "India Mail train", fact: "Changed to the steamship Victoria" },
  { id: "port-said", name: "Port Said", country: "Egypt", lat: 31.3, lon: 32.3, arrive: "1889-11-27 15:30", depart: "1889-11-27 20:00", mode: "ship", by: "Steamship Victoria", fact: "The ship coaled before the Suez Canal" },
  { id: "aden", name: "Aden", country: "Yemen", lat: 12.8, lon: 45.0, arrive: "1889-12-03 11:00", depart: "1889-12-03 17:00", mode: "ship", by: "Steamship Victoria", fact: "A coaling stop at the mouth of the Red Sea" },
  { id: "colombo", name: "Colombo", country: "Sri Lanka", lat: 6.9, lon: 79.8, arrive: "1889-12-08 09:00", depart: "1889-12-12 13:00", mode: "ship", by: "Steamship Victoria", fact: "Held for days waiting for the steamship Oriental" },
  { id: "penang", name: "Penang", country: "Malaysia", lat: 5.4, lon: 100.3, arrive: "1889-12-16 07:00", depart: "1889-12-16 14:00", mode: "ship", by: "Steamship Oriental", fact: "Six hours ashore" },
  { id: "singapore", name: "Singapore", country: "Singapore", lat: 1.3, lon: 103.8, arrive: "1889-12-18 05:00", depart: "1889-12-18 19:00", mode: "ship", by: "Steamship Oriental", fact: "Bought a monkey, which traveled home with her" },
  { id: "hong-kong", name: "Hong Kong", country: "China", lat: 22.3, lon: 114.2, arrive: "1889-12-23 07:00", depart: "1889-12-28 14:30", mode: "ship", by: "Steamship Oriental", fact: "Learned that a rival, Elizabeth Bisland, was racing her the other way" },
  { id: "yokohama", name: "Yokohama", country: "Japan", lat: 35.4, lon: 139.6, arrive: "1890-01-03 08:00", depart: "1890-01-07 10:55", mode: "ship", by: "Steamship Oceanic", fact: "Five days in Japan, with visits to Tokyo and Kamakura" },
  { id: "san-francisco", name: "San Francisco", country: "United States", lat: 37.8, lon: -122.4, arrive: "1890-01-21 08:00", depart: "1890-01-21 09:00", mode: "ship", by: "Steamship Oceanic", fact: "A special train waited for her across the bay" },
  { id: "albuquerque", name: "Albuquerque", country: "United States", lat: 35.1, lon: -106.6, via: true },
  { id: "kansas-city", name: "Kansas City", country: "United States", lat: 39.1, lon: -94.6, via: true },
  { id: "chicago", name: "Chicago", country: "United States", lat: 41.9, lon: -87.6, arrive: "1890-01-24 07:05", depart: "1890-01-24 10:20", mode: "train", by: "Special train", fact: "Crossed from San Francisco in about 71 hours" },
  { id: "pittsburgh", name: "Pittsburgh", country: "United States", lat: 40.4, lon: -80.0, via: true },
  { id: "jersey-city", name: "Jersey City", country: "United States", lat: 40.7, lon: -74.0, arrive: "1890-01-25 15:51", mode: "train", by: "Pennsylvania Railroad", fact: "Cannons fired from the Battery to greet her" },
];

const ZEPPELIN: Stop[] = [
  { id: "lakehurst", name: "Lakehurst", country: "United States", lat: 40.0, lon: -74.4, depart: "1929-08-07 23:45", utc: -4, fact: "Its newspaper sponsor asked for a start and finish in America" },
  { id: "friedrichshafen", name: "Friedrichshafen", country: "Germany", lat: 47.7, lon: 9.5, arrive: "1929-08-10 13:05", depart: "1929-08-15 04:30", utc: 1, mode: "airship", by: "Airship", fact: "The Zeppelin's home base, where it rested four days" },
  { id: "yakutsk", name: "Yakutsk", country: "Russia", lat: 62.0, lon: 129.7, via: true },
  { id: "kasumigaura", name: "Tokyo (Kasumigaura)", country: "Japan", lat: 36.0, lon: 140.2, arrive: "1929-08-19 18:30", depart: "1929-08-23 15:15", utc: 9, mode: "airship", by: "Airship, nonstop across Siberia", fact: "About 11,000 km without a stop, the longest leg of the flight" },
  { id: "golden-gate", name: "San Francisco", country: "United States", lat: 37.8, lon: -122.5, via: true },
  { id: "los-angeles", name: "Los Angeles", country: "United States", lat: 33.9, lon: -118.4, arrive: "1929-08-26 05:15", depart: "1929-08-27 00:15", utc: -8, mode: "airship", by: "Airship, nonstop across the Pacific", fact: "The first nonstop flight across the Pacific" },
  { id: "el-paso", name: "El Paso", country: "United States", lat: 31.8, lon: -106.4, via: true },
  { id: "kansas-city-29", name: "Kansas City", country: "United States", lat: 39.1, lon: -94.6, via: true },
  { id: "chicago-29", name: "Chicago", country: "United States", lat: 41.9, lon: -87.6, via: true },
  { id: "cleveland", name: "Cleveland", country: "United States", lat: 41.5, lon: -81.7, via: true },
  { id: "lakehurst-end", name: "Lakehurst", country: "United States", lat: 40.0, lon: -74.4, arrive: "1929-08-29 07:15", utc: -4, mode: "airship", by: "Airship, across the United States", fact: "Home in a little over 21 days" },
];

const POST: Stop[] = [
  { id: "floyd-bennett", name: "New York", country: "United States", lat: 40.6, lon: -73.9, depart: "1933-07-15 05:10", utc: -4, fact: "He flew alone, with an autopilot and a radio direction finder" },
  { id: "berlin", name: "Berlin", country: "Germany", lat: 52.5, lon: 13.4, arrive: "1933-07-16 11:55", depart: "1933-07-16 13:55", utc: 1, mode: "plane", by: "Lockheed Vega Winnie Mae", fact: "Nonstop from New York in under 26 hours" },
  { id: "konigsberg", name: "Königsberg", country: "Russia", lat: 54.7, lon: 20.6, arrive: "1933-07-16 19:00", depart: "1933-07-17 09:00", utc: 1, mode: "plane", by: "Winnie Mae", fact: "Bad weather ahead, so he stopped to sleep" },
  { id: "moscow", name: "Moscow", country: "Russia", lat: 55.8, lon: 37.5, arrive: "1933-07-17 15:00", depart: "1933-07-17 17:15", utc: 3, mode: "plane", by: "Winnie Mae", fact: "An unplanned stop to fix the autopilot" },
  { id: "novosibirsk", name: "Novosibirsk", country: "Russia", lat: 55.0, lon: 82.9, arrive: "1933-07-18 09:30", depart: "1933-07-18 11:55", utc: 6, mode: "plane", by: "Winnie Mae", fact: "The American flier Fay Gillis ran his refueling" },
  { id: "irkutsk", name: "Irkutsk", country: "Russia", lat: 52.3, lon: 104.3, arrive: "1933-07-18 20:15", depart: "1933-07-19 12:00", utc: 8, mode: "plane", by: "Winnie Mae", fact: "Storms over the mountains held him overnight" },
  { id: "rukhlovo", name: "Rukhlovo", country: "Russia", lat: 54.0, lon: 123.9, arrive: "1933-07-19 20:32", depart: "1933-07-20 05:25", utc: 9, mode: "plane", by: "Winnie Mae", fact: "Forced down by weather onto a poor field" },
  { id: "khabarovsk", name: "Khabarovsk", country: "Russia", lat: 48.5, lon: 135.1, arrive: "1933-07-20 10:45", depart: "1933-07-20 13:58", utc: 10, mode: "plane", by: "Winnie Mae", fact: "New spark plugs before the long hop to Alaska" },
  { id: "flat", name: "Flat", country: "United States", lat: 62.5, lon: -158.0, arrive: "1933-07-20 16:40", depart: "1933-07-21 07:28", utc: -10, mode: "plane", by: "Winnie Mae", fact: "A bent propeller, mended with parts flown in from Fairbanks" },
  { id: "fairbanks", name: "Fairbanks", country: "United States", lat: 64.8, lon: -147.7, arrive: "1933-07-21 10:45", depart: "1933-07-21 17:45", utc: -10, mode: "plane", by: "Winnie Mae", fact: "Fuel and a few hours' rest" },
  { id: "edmonton", name: "Edmonton", country: "Canada", lat: 53.6, lon: -113.5, arrive: "1933-07-22 06:07", depart: "1933-07-22 07:41", utc: -7, mode: "plane", by: "Winnie Mae", fact: "Rain had soaked the field, so he took off from a city avenue" },
  { id: "floyd-bennett-end", name: "New York", country: "United States", lat: 40.6, lon: -73.9, arrive: "1933-07-22 23:59", utc: -4, mode: "plane", by: "Winnie Mae", fact: "About 50,000 people met him at Floyd Bennett Field" },
];

export const JOURNEYS: Journey[] = [
  {
    id: "bly",
    name: "Nellie Bly",
    short: "Bly",
    year: "1889",
    traveller: "Nellie Bly, reporter",
    total: "72 days 6 h 11 min",
    totalShort: "72 d 6 h",
    km: 40070,
    summary: "By steamship and train",
    stops: BLY,
  },
  {
    id: "zeppelin",
    name: "Graf Zeppelin",
    short: "Zeppelin",
    year: "1929",
    traveller: "The airship LZ 127 and its crew",
    total: "21 days 5 h 31 min",
    totalShort: "21 d 6 h",
    km: 33234,
    summary: "About 12 days in the air",
    stops: ZEPPELIN,
  },
  {
    id: "post",
    name: "Wiley Post",
    short: "Post",
    year: "1933",
    traveller: "Wiley Post, flying alone",
    total: "7 days 18 h 49 min",
    totalShort: "7 d 19 h",
    km: 25099,
    summary: "Flying alone, a first",
    stops: POST,
  },
];

export const JOURNEY_BY_ID = new Map(JOURNEYS.map((j) => [j.id, j]));
