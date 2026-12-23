import type { Real } from "@/lib/real-data/types";

/*
 * Real data for the creative Pie & Donut demos, keyed by slug. Only the lazy creative builders import it, so it loads
 * with them. Every number and source comes from `docs/real-world-data/scroll-pie-xy.md`.
 */

/** Shares of one whole, in the order they are drawn. */
interface Shares {
  labels: readonly string[];
  values: readonly number[];
  /** A headline in the middle of the chart, with a line beneath it. */
  centre?: { value: string; caption: string };
}

export const PIE_DONUT_CREATIVE = {
  "semi-circle-donut": {
    copy: { caption: "Northern seasons 2026–27: summer lasts longest", source: ["US Naval Observatory", "timeanddate.com"], category: "Season", suffix: " days" },
    data: {
      labels: ["Spring", "Summer", "Autumn", "Winter"],
      values: [92.73, 93.65, 89.86, 88.98],
      centre: { value: "365.2 days", caption: "equinox to equinox" },
    },
    note: "Each season runs from an equinox or solstice to the next, from March 2026 to March 2027. Earth moves slowest in early July, when it is farthest from the Sun.",
    sources: [
      { name: "US Naval Observatory: seasons of 2026", url: "https://aa.usno.navy.mil/api/seasons?year=2026" },
      { name: "US Naval Observatory: seasons of 2027", url: "https://aa.usno.navy.mil/api/seasons?year=2027" },
      { name: "timeanddate.com: solstices and equinoxes, 2026", url: "https://www.timeanddate.com/calendar/seasons.html?year=2026&n=1440" },
      { name: "timeanddate.com: perihelion and aphelion", url: "https://www.timeanddate.com/astronomy/perihelion-aphelion-solstice.html" },
    ],
  } satisfies Real<Shares>,
  "waffle-chart": {
    copy: { caption: "What the universe is made of", source: ["ESA Planck", "NASA"], category: "Part", suffix: "%" },
    data: {
      labels: ["Dark energy", "Dark matter", "Ordinary matter"],
      values: [68, 27, 5],
    },
    note: "Each square is one percent of all the energy in the universe. Everything we can see is made of the five squares of ordinary matter.",
    sources: [
      { name: "ESA: Planck reveals an almost perfect Universe", url: "https://www.esa.int/Science_Exploration/Space_Science/Planck/Planck_reveals_an_almost_perfect_Universe" },
      { name: "NASA: dark energy", url: "https://science.nasa.gov/dark-energy/" },
    ],
  } satisfies Real<Shares>,
} satisfies Record<string, Real>;
