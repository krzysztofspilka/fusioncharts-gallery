import type { Real } from "@/lib/real-data/types";

/*
 * Real data for the clock and the compass, which load with the creative builders. Only those builders import it.
 * Every number and source comes from `docs/real-world-data/relationship-gauges-interactive.md`.
 */

/** A clock set to one time zone, and the time it shows before the live feed takes over. */
interface Clock {
  /** An IANA time zone the clock keeps; UTC is the prime meridian's time. */
  timeZone: "UTC";
  /** Hour, minute and second shown until the first tick. */
  start: readonly [number, number, number];
}

/** A bearing in degrees from north, with what the needle and its opposite point at. */
interface Bearing {
  heading: number;
  labels: { heading: string; opposite: string };
}

export const GAUGES_CREATIVE = {
  clock: {
    copy: { caption: "Time at the prime meridian, Greenwich (UTC)", source: ["Royal Museums Greenwich", "1884 conference protocols"], category: "Hand" },
    data: { timeZone: "UTC", start: [10, 10, 30] },
    note: "In 1884, delegates in Washington chose Greenwich as the prime meridian. London keeps this time only in winter.",
    sources: [
      { name: "Royal Museums Greenwich: why the prime meridian is at Greenwich", url: "https://www.rmg.co.uk/stories/time/what-prime-meridian-why-it-greenwich" },
      { name: "International Meridian Conference, 1884: protocols", url: "https://www.gutenberg.org/cache/epub/17759/pg17759.txt" },
      { name: "Royal Museums Greenwich: Greenwich Mean Time", url: "https://www.rmg.co.uk/stories/time/greenwich-mean-time-gmt" },
    ],
  } satisfies Real<Clock>,
  compass: {
    copy: { caption: "Stonehenge faces the midsummer sunrise", source: ["English Heritage", "Royal Astronomical Society"], suffix: "°" },
    data: { heading: 50, labels: { heading: "Midsummer sunrise", opposite: "Midwinter sunset" } },
    note: "The midsummer sun rises at about 50° from north, and the midwinter sun sets opposite it. The Avenue's own axis is 49.6°.",
    sources: [
      { name: "English Heritage: understanding Stonehenge", url: "https://www.english-heritage.org.uk/visit/places/stonehenge/history-and-stories/understanding-stonehenge/" },
      { name: "Royal Astronomical Society: Stonehenge and ancient astronomy", url: "https://www.ras.ac.uk/sites/default/files/2018-06/Stonehenge.LowRes.pdf" },
      { name: "Norman Lockyer: Stonehenge astronomically considered", url: "https://www.gutenberg.org/cache/epub/62342/pg62342.txt" },
      { name: "timeanddate.com: Salisbury, June 2026", url: "https://www.timeanddate.com/sun/uk/salisbury?month=6&year=2026" },
      { name: "timeanddate.com: Salisbury, December 2026", url: "https://www.timeanddate.com/sun/uk/salisbury?month=12&year=2026" },
    ],
  } satisfies Real<Bearing>,
} satisfies Record<string, Real>;
