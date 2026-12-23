import type { Real } from "@/lib/real-data/types";

/** Yearly values of several items, for a race between them. */
export interface Race {
  first: number;
  last: number;
  items: readonly { name: string; values: readonly number[] }[];
}

/** Bodies on their orbits: distance from the Sun and speed away from it on 1 January each year, and the orbit's length. */
export interface Orbits {
  first: number;
  last: number;
  bodies: readonly { name: string; period: number; distance: readonly number[]; speed: readonly number[] }[];
  /** Dates two publishers confirm, for the tooltips. */
  moments: readonly { body: string; text: string }[];
}

/**
 * Real data for the Real-time group's creative demos, keyed by slug. Only the creative builders import it, so it loads
 * with them. Every number and source comes from `docs/real-world-data/realtime-time-project.md`.
 */
export const REALTIME_CREATIVE = {
  "bar-chart-race": {
    copy: { caption: "Solar power generation by country, 2014 to 2024", source: ["Ember", "IRENA"], yAxis: "Solar generation", suffix: " TWh" },
    data: {
      first: 2014,
      last: 2024,
      items: [
        { name: "China", values: [23.5, 39.5, 66.5, 117.8, 176.9, 224, 261.1, 327, 427.3, 584.2, 839] },
        { name: "United States", values: [28.9, 39, 54.9, 77.3, 93.4, 106.9, 130.7, 164.4, 205.1, 238.9, 303.8] },
        { name: "Japan", values: [23.5, 34.5, 43.3, 53.5, 61.2, 67.4, 75.7, 84.2, 91.1, 96.4, 96.8] },
        { name: "Germany", values: [35.5, 38.1, 37.6, 38.8, 44.3, 45.2, 49.5, 49.3, 60.3, 63.9, 74.1] },
        { name: "Brazil", values: [0, 0.1, 0.1, 0.8, 3.5, 6.7, 10.7, 16.8, 30.1, 50.6, 70.7] },
        { name: "Spain", values: [13.7, 13.9, 13.6, 14.4, 12.7, 15.1, 20.7, 27.1, 35.7, 48.6, 58.3] },
        { name: "Italy", values: [22.3, 22.9, 22.1, 24.4, 22.7, 23.7, 24.9, 25, 28.1, 30.7, 36] },
        { name: "France", values: [6.4, 7.8, 8.7, 8.9, 11.2, 12, 13.1, 15.3, 19.3, 22.6, 25.1] },
      ],
    } satisfies Race,
    note: "Electricity made by solar panels each year, from Ember. IRENA's figures agree within 2% for most countries; Japan's 2016 value is the widest gap, at 5%. The United States is checked against the Energy Institute.",
    sources: [
      { name: "Ember: yearly electricity data", url: "https://ember-energy.org/data/yearly-electricity-data/" },
      { name: "Ember: yearly generation, CSV", url: "https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv" },
      { name: "IRENA: renewable energy statistics 2026", url: "https://pxweb.irena.org/api/v1/en/IRENASTAT/Power%20Capacity%20and%20Generation/Country_ELECSTAT_2026_H2_PX.px" },
      { name: "Energy Institute: Statistical Review of World Energy 2026", url: "https://www.energyinst.org/statistical-review/resources-and-data-downloads" },
    ],
  },
  "animated-bubble-chart": {
    copy: { caption: "Comets speed up near the Sun and slow far away", source: ["NASA JPL", "Paris Observatory"], xAxis: "Distance from the Sun", yAxis: "Speed away from the Sun" },
    data: {
      first: 1980,
      last: 2030,
      bodies: [
        { name: "Halley's Comet", period: 76, distance: [16.2, 14.5, 12.7, 10.6, 8.2, 5.3, 1, 4.5, 7.6, 10.1, 12.2, 14.1, 15.8, 17.3, 18.8, 20.1, 21.3, 22.4, 23.5, 24.5, 25.5, 26.3, 27.2, 27.9, 28.7, 29.3, 30, 30.6, 31.1, 31.6, 32.1, 32.5, 32.9, 33.3, 33.6, 33.9, 34.2, 34.4, 34.6, 34.8, 34.9, 35, 35.1, 35.1, 35.1, 35.1, 35.1, 35, 34.9, 34.7, 34.6], speed: [-7.5, -8.3, -9.2, -10.5, -12.3, -15.8, -26.5, 17.1, 12.9, 10.8, 9.4, 8.4, 7.7, 7, 6.5, 6, 5.6, 5.2, 4.9, 4.6, 4.3, 4, 3.8, 3.5, 3.3, 3.1, 2.9, 2.7, 2.5, 2.3, 2.2, 2, 1.8, 1.7, 1.5, 1.3, 1.2, 1, 0.9, 0.7, 0.6, 0.4, 0.3, 0.1, 0, -0.2, -0.3, -0.5, -0.6, -0.8, -0.9] },
        { name: "Comet Hale–Bopp", period: 2400, distance: [36.1, 34.7, 33.2, 31.7, 30.2, 28.7, 27, 25.4, 23.7, 21.9, 20, 18.1, 16, 13.8, 11.4, 8.8, 5.7, 1.8, 3.9, 7.3, 10.1, 12.6, 14.9, 17, 19, 20.9, 22.7, 24.4, 26.1, 27.7, 29.3, 30.8, 32.3, 33.7, 35.2, 36.5, 37.9, 39.2, 40.6, 41.8, 43.1, 44.4, 45.6, 46.8, 48, 49.1, 50.3, 51.4, 52.6, 53.7, 54.8], speed: [-6.7, -6.8, -7, -7.1, -7.3, -7.5, -7.8, -8, -8.3, -8.6, -9, -9.5, -10.1, -10.8, -11.8, -13.3, -16.1, -21.9, 18.5, 14.4, 12.4, 11.2, 10.3, 9.7, 9.2, 8.7, 8.4, 8.1, 7.8, 7.6, 7.3, 7.1, 7, 6.8, 6.7, 6.5, 6.4, 6.3, 6.2, 6.1, 5.9, 5.9, 5.8, 5.7, 5.6, 5.5, 5.5, 5.4, 5.3, 5.3, 5.2] },
        { name: "Comet Pons–Brooks", period: 71, distance: [31.7, 32, 32.3, 32.5, 32.7, 32.9, 33, 33.1, 33.2, 33.2, 33.2, 33.1, 33.1, 33, 32.8, 32.6, 32.4, 32.2, 31.9, 31.6, 31.2, 30.8, 30.4, 29.9, 29.4, 28.8, 28.2, 27.5, 26.8, 26.1, 25.2, 24.4, 23.4, 22.4, 21.4, 20.2, 19, 17.6, 16.1, 14.5, 12.8, 10.8, 8.5, 5.7, 2, 3.7, 6.9, 9.4, 11.6, 13.5, 15.2], speed: [1.6, 1.4, 1.2, 1.1, 0.9, 0.7, 0.5, 0.4, 0.2, 0.1, -0.1, -0.3, -0.4, -0.6, -0.8, -0.9, -1.1, -1.3, -1.5, -1.6, -1.8, -2, -2.2, -2.4, -2.6, -2.8, -3, -3.2, -3.5, -3.7, -4, -4.3, -4.6, -4.9, -5.3, -5.7, -6.1, -6.6, -7.2, -8, -8.9, -10, -11.8, -14.7, -22.3, 18.2, 13.3, 11, 9.6, 8.5, 7.7] },
        { name: "Comet Tempel–Tuttle", period: 33, distance: [19.4, 19.5, 19.5, 19.5, 19.3, 19, 18.7, 18.2, 17.6, 17, 16.2, 15.2, 14.1, 12.9, 11.4, 9.7, 7.6, 5, 1.3, 4, 6.8, 9.1, 10.9, 12.4, 13.8, 14.9, 15.9, 16.8, 17.5, 18.1, 18.6, 19, 19.3, 19.6, 19.7, 19.7, 19.6, 19.5, 19.2, 18.9, 18.4, 17.9, 17.2, 16.4, 15.5, 14.4, 13.2, 11.8, 10.1, 8.1, 5.6], speed: [0.8, 0.3, -0.1, -0.6, -1, -1.5, -2, -2.5, -3, -3.5, -4.1, -4.8, -5.5, -6.4, -7.5, -8.9, -10.9, -14.3, -17.9, 16, 11.8, 9.5, 8, 6.8, 5.9, 5.1, 4.4, 3.8, 3.2, 2.7, 2.2, 1.7, 1.2, 0.8, 0.3, -0.1, -0.5, -1, -1.4, -1.9, -2.4, -2.9, -3.5, -4, -4.7, -5.4, -6.3, -7.3, -8.6, -10.4, -13.3] },
        { name: "Pluto", period: 248, distance: [30.2, 30.1, 30, 29.9, 29.8, 29.8, 29.7, 29.7, 29.7, 29.7, 29.7, 29.7, 29.7, 29.7, 29.8, 29.8, 29.9, 29.9, 30, 30.1, 30.2, 30.3, 30.5, 30.6, 30.7, 30.9, 31.1, 31.2, 31.4, 31.6, 31.8, 32, 32.2, 32.4, 32.6, 32.8, 33, 33.2, 33.5, 33.7, 34, 34.2, 34.4, 34.7, 34.9, 35.2, 35.4, 35.7, 35.9, 36.2, 36.4], speed: [-0.5, -0.4, -0.4, -0.4, -0.3, -0.3, -0.2, -0.2, -0.1, 0, 0, 0.1, 0.1, 0.2, 0.2, 0.3, 0.3, 0.4, 0.4, 0.5, 0.5, 0.6, 0.6, 0.7, 0.7, 0.7, 0.8, 0.8, 0.8, 0.9, 0.9, 0.9, 1, 1, 1, 1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2] },
      ],
      moments: [
        { body: "Halley's Comet", text: "Closest to the Sun on 9 February 1986" },
        { body: "Halley's Comet", text: "Farthest from the Sun on 9 December 2023, at 35.1 AU" },
        { body: "Comet Hale–Bopp", text: "Closest to the Sun on 1 April 1997" },
      ],
    } satisfies Orbits,
    note: "Positions on 1 January each year, seen from the centre of the Sun; the chart moves in straight steps between them. Negative speeds mean the body is heading towards the Sun. Bubble size is the time one orbit takes, from 33 years to about 2,400.",
    sources: [
      {
        name: "NASA JPL Horizons: Halley's Comet from the Sun, 1980 to 2030",
        url: "https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=%27DES%3D1P%3BCAP%3BNOFRAG%27&OBJ_DATA=%27YES%27&MAKE_EPHEM=%27YES%27&EPHEM_TYPE=%27OBSERVER%27&CENTER=%27500%4010%27&START_TIME=%271980-01-01%27&STOP_TIME=%272030-01-01%27&STEP_SIZE=%271+y%27&QUANTITIES=%2719%2C20%27&TIME_TYPE=%27UT%27&CSV_FORMAT=%27NO%27",
      },
      {
        name: "Paris Observatory (IMCCE) Miriade: Halley's Comet in 1980",
        url: "https://ssp.imcce.fr/webservices/miriade/api/ephemcc.php?-name=c%3A1P&-type=&-ep=1980-01-01T00:00:00&-nbd=1&-step=1d&-tscale=UTC&-observer=@sun&-theory=INPOP&-teph=1&-tcoor=1&-rplane=1&-mime=text&-output=--iso&-from=research",
      },
      { name: "NASA JPL Small-Body Database: Halley's Comet", url: "https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=1P&full-prec=1" },
      { name: "IAU Minor Planet Center: Halley's Comet", url: "https://www.minorplanetcenter.net/db_search/show_object?object_id=1P" },
      { name: "NASA NSSDCA: Pluto fact sheet", url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html" },
      { name: "Johns Hopkins APL: the Pluto system", url: "https://www.pluto.jhuapl.edu/Pluto/The-Pluto-System.php" },
      { name: "NASA NSSDCA: comet fact sheet", url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/cometfact.html" },
      { name: "EarthSky: Halley's Comet at its farthest point, 2023", url: "https://earthsky.org/space/comet-halley-reaches-its-farthest-point-from-the-sun-aphelion-dec-9-2023/" },
      { name: "Universe Today: Halley's Comet passes aphelion", url: "https://www.universetoday.com/164599/famed-halleys-comet-passes-aphelion-this-weekend/" },
      { name: "NASA NSSDCA: Comet Hale-Bopp", url: "https://nssdc.gsfc.nasa.gov/planetary/halebopp.html" },
      { name: "IAU Central Bureau: Comet Hale-Bopp", url: "https://tamkin3.eps.harvard.edu/pressinfo/HaleBopp.html" },
    ],
  },
} satisfies Record<string, Real>;
