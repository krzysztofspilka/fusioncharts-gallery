/**
 * Nineteen great observatories at work today, of three kinds, for the Icon Map example. Positions, sizes and first-light
 * years are confirmed in two sources each; see the entry's sources in `src/lib/map-demos.ts`. Heights are above sea
 * level, null where no source gives one.
 */

export type Kind = "optical" | "radio" | "waves";

export interface Observatory {
  id: string;
  name: string;
  /** A short name for labels and chart rows. */
  short: string;
  kind: Kind;
  site: string;
  country: string;
  lat: number;
  lon: number;
  /** Metres above sea level. */
  height: number | null;
  /** True when the height is only approximate. */
  approx?: true;
  /** Its headline size, in words. */
  size: string;
  firstLight: number;
  fact: string;
}

export const KIND_NAME: Record<Kind, string> = {
  optical: "Optical and infrared telescopes",
  radio: "Radio telescopes and arrays",
  waves: "Gravitational-wave detectors",
};

export const KIND_SHORT: Record<Kind, string> = { optical: "Optical", radio: "Radio", waves: "Gravitational waves" };

export const OBSERVATORIES: Observatory[] = [
  { id: "keck", name: "W. M. Keck Observatory", short: "Keck", kind: "optical", site: "Maunakea, Hawaii", country: "United States", lat: 19.83, lon: -155.47, height: 4145, size: "Two 10 m mirrors", firstLight: 1990, fact: "Its observations helped win the 2020 Nobel Prize in Physics for the black hole at the centre of our galaxy." },
  { id: "vlt", name: "Very Large Telescope", short: "VLT", kind: "optical", site: "Cerro Paranal", country: "Chile", lat: -24.63, lon: -70.4, height: 2635, size: "Four 8.2 m mirrors", firstLight: 1998, fact: "It took the first image of a planet outside the Solar System." },
  { id: "gtc", name: "Gran Telescopio Canarias", short: "GTC", kind: "optical", site: "La Palma, Canary Islands", country: "Spain", lat: 28.76, lon: -17.89, height: 2267, size: "10.4 m mirror", firstLight: 2007, fact: "The largest single-mirror optical telescope in the world." },
  { id: "salt", name: "Southern African Large Telescope", short: "SALT", kind: "optical", site: "Sutherland", country: "South Africa", lat: -32.38, lon: 20.81, height: 1798, size: "11 m mirror of 91 segments", firstLight: 2005, fact: "The largest optical telescope in the Southern Hemisphere." },
  { id: "lbt", name: "Large Binocular Telescope", short: "LBT", kind: "optical", site: "Mount Graham, Arizona", country: "United States", lat: 32.7, lon: -109.89, height: 3221, size: "Two 8.4 m mirrors", firstLight: 2005, fact: "Its two mirrors together gather as much light as a single 11.8 m mirror." },
  { id: "rubin", name: "Vera C. Rubin Observatory", short: "Rubin", kind: "optical", site: "Cerro Pachón", country: "Chile", lat: -30.24, lon: -70.75, height: 2647, size: "8.4 m mirror", firstLight: 2025, fact: "It carries the largest digital camera ever built, with 3.2 gigapixels." },
  { id: "aat", name: "Anglo-Australian Telescope", short: "AAT", kind: "optical", site: "Siding Spring", country: "Australia", lat: -31.28, lon: 149.07, height: 1164, size: "3.9 m mirror", firstLight: 1974, fact: "Named for the two countries that built it." },
  { id: "alma", name: "Atacama Large Millimeter Array", short: "ALMA", kind: "radio", site: "Chajnantor plateau", country: "Chile", lat: -23.03, lon: -67.76, height: 5000, size: "66 antennas", firstLight: 2011, fact: "Part of the network that took the first image of a black hole, in 2019." },
  { id: "fast", name: "Five-hundred-meter Aperture Spherical Telescope", short: "FAST", kind: "radio", site: "Pingtang, Guizhou", country: "China", lat: 25.65, lon: 106.86, height: 1000, approx: true, size: "500 m dish", firstLight: 2016, fact: "The largest single-dish radio telescope in the world. It has found more than 1,000 pulsars." },
  { id: "gbt", name: "Green Bank Telescope", short: "Green Bank", kind: "radio", site: "Green Bank, West Virginia", country: "United States", lat: 38.43, lon: -79.84, height: 807, size: "100 by 110 m dish", firstLight: 2000, fact: "The largest fully steerable radio telescope in the world." },
  { id: "effelsberg", name: "Effelsberg 100-m Radio Telescope", short: "Effelsberg", kind: "radio", site: "Bad Münstereifel", country: "Germany", lat: 50.52, lon: 6.88, height: 319, size: "100 m dish", firstLight: 1971, fact: "One of the largest fully steerable radio telescopes in the world." },
  { id: "vla", name: "Very Large Array", short: "VLA", kind: "radio", site: "Plains of San Agustin, New Mexico", country: "United States", lat: 34.08, lon: -107.62, height: 2124, size: "27 dishes of 25 m", firstLight: 1980, fact: "In 1984 it revealed long magnetic filaments near the centre of our galaxy." },
  { id: "meerkat", name: "MeerKAT", short: "MeerKAT", kind: "radio", site: "Karoo, near Carnarvon", country: "South Africa", lat: -30.71, lon: 21.44, height: 1087, size: "64 dishes of 13.5 m", firstLight: 2016, fact: "In 2019 it found giant radio bubbles above and below the centre of our galaxy." },
  { id: "parkes", name: "Parkes Radio Telescope, Murriyang", short: "Parkes", kind: "radio", site: "Parkes, New South Wales", country: "Australia", lat: -33.0, lon: 148.26, height: 415, size: "64 m dish", firstLight: 1961, fact: "Its pictures of the first moonwalk were so clear that most of the broadcast used them." },
  { id: "lofar", name: "Low-Frequency Array", short: "LOFAR", kind: "radio", site: "Exloo, Drenthe", country: "Netherlands", lat: 52.92, lon: 6.87, height: null, size: "52 stations", firstLight: 2010, fact: "Its stations reach across Europe, with the core in the Netherlands." },
  { id: "ligo-hanford", name: "LIGO Hanford", short: "LIGO Hanford", kind: "waves", site: "Hanford, Washington", country: "United States", lat: 46.46, lon: -119.41, height: 163, size: "4 km arms", firstLight: 2002, fact: "With its twin in Louisiana, it made the first direct detection of gravitational waves, in 2015." },
  { id: "ligo-livingston", name: "LIGO Livingston", short: "LIGO Livingston", kind: "waves", site: "Livingston, Louisiana", country: "United States", lat: 30.56, lon: -90.77, height: 19, size: "4 km arms", firstLight: 2002, fact: "With its twin in Washington, it made the first direct detection of gravitational waves, in 2015." },
  { id: "virgo", name: "Virgo", short: "Virgo", kind: "waves", site: "Cascina, near Pisa", country: "Italy", lat: 43.63, lon: 10.5, height: null, size: "3 km arms", firstLight: 2007, fact: "In 2017 it joined LIGO for the first detection made by three detectors." },
  { id: "kagra", name: "KAGRA", short: "KAGRA", kind: "waves", site: "Kamioka, Gifu", country: "Japan", lat: 36.41, lon: 137.31, height: 350, size: "3 km arms, 200 m underground", firstLight: 2020, fact: "Built deep underground, with mirrors cooled to about 20 K." },
];

export const OBSERVATORY_BY_ID = new Map(OBSERVATORIES.map((o) => [o.id, o]));
