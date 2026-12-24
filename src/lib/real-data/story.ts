import type { Real } from "@/lib/real-data/types";

/** A moment on the long scale of time, and how many years ago it was, counted from 2026. */
interface Moment {
  label: string;
  /** When, in words, as the sources date it. */
  when: string;
  yearsAgo: number;
}

/**
 * Real data for the story on the home page, keyed like every real-data module, with a `story-` prefix. Only the story's
 * build-time model imports this. Every number has two independent sources, read on 23 December 2026; where a series
 * rests on one compiler, the note says so. The research is in `docs/showcase/STORY.md`.
 */
export const STORY = {
  "story-earth": {
    copy: { caption: "Earth is 4.54 billion years old", source: ["USGS", "Natural History Museum"] },
    data: { ageGyr: 4.54, marginGyr: 0.05 },
    note: "From radiometric dating of meteorites and the oldest minerals on Earth, to within about 50 million years.",
    sources: [
      { name: "USGS: Age of the Earth", url: "https://pubs.usgs.gov/gip/geotime/age.html" },
      { name: "Natural History Museum, London: Planet Earth", url: "https://www.nhm.ac.uk/discover/factfile-earth.html" },
    ],
  } satisfies Real<{ ageGyr: number; marginGyr: number }>,
  "story-deep-time": {
    copy: { caption: "How long ago, in years, on a scale of powers of ten", source: ["USGS", "Smithsonian"], suffix: " years ago" },
    data: [
      { label: "Earth forms", when: "4.54 billion years ago", yearsAgo: 4_540_000_000 },
      { label: "Our species", when: "about 300,000 years ago", yearsAgo: 300_000 },
      { label: "Writing", when: "before 3200 BC", yearsAgo: 5_200 },
      { label: "First steps on the Moon", when: "20 July 1969", yearsAgo: 57 },
    ],
    note: "Years before 2026. The oldest known Homo sapiens fossils, from Jebel Irhoud in Morocco, are about 300,000 years old. Cuneiform was invented in Mesopotamia before 3200 BC, first to keep accounts of grain and animals.",
    sources: [
      { name: "USGS: Age of the Earth", url: "https://pubs.usgs.gov/gip/geotime/age.html" },
      { name: "Natural History Museum, London: Planet Earth", url: "https://www.nhm.ac.uk/discover/factfile-earth.html" },
      { name: "Smithsonian Human Origins: our species arose at least 300,000 years ago", url: "https://humanorigins.si.edu/research/whats-hot-human-origins/our-species-arose-least-300000-years-ago" },
      { name: "Nature (Hublin et al., 2017): new fossils from Jebel Irhoud", url: "https://www.nature.com/articles/nature22336" },
      { name: "British Museum: Time(table) travellers", url: "https://www.britishmuseum.org/blog/timetable-travellers" },
      { name: "The Met: the origins of writing", url: "https://www.metmuseum.org/essays/the-origins-of-writing" },
      { name: "NASA: July 20, 1969, one giant leap for mankind", url: "https://www.nasa.gov/history/july-20-1969-one-giant-leap-for-mankind/" },
      { name: "Royal Museums Greenwich: how many people have walked on the Moon?", url: "https://www.rmg.co.uk/stories/space-astronomy/how-many-people-have-walked-on-moon" },
    ],
  } satisfies Real<readonly Moment[]>,
  "story-space": {
    copy: { caption: "How far we reached, from the Moon to Voyager 1", source: ["NASA", "Royal Museums Greenwich"] },
    data: { moonKm: 384_400, earthRadiusKm: 6_371, moonRadiusKm: 1_737.4, lightKmPerSecond: 299_792.458, lightDay: "2026-11-18" },
    note: "The Moon's average distance is 384,400 km, and its radius 0.2727 of the Earth's, so it is drawn at 27% of the Earth's width, about 30 Earth widths away. Voyager 1 reached one light-day from Earth on 18 November 2026: the distance light covers in a day at its exact speed, 299,792.458 km a second, about 25.9 billion km.",
    sources: [
      { name: "NASA Science: Moon facts", url: "https://science.nasa.gov/moon/facts/" },
      { name: "Royal Museums Greenwich: how far away is the Moon?", url: "https://www.rmg.co.uk/stories/space-astronomy/how-far-away-moon" },
      { name: "NASA: Moon fact sheet", url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html" },
      { name: "NASA: Earth fact sheet", url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html" },
      { name: "NASA JPL: Voyager 1 reaches one light-day from Earth", url: "https://www.jpl.nasa.gov/news/nasas-voyager-1-makes-history-reaching-one-light-day-from-earth/" },
      { name: "EarthSky: Voyager 1 one light-day from Earth", url: "https://earthsky.org/space/voyager-1-1-light-day-from-earth-november-17-18-2026/" },
      { name: "NIST: speed of light in vacuum, exact", url: "https://physics.nist.gov/cgi-bin/cuu/Value?c" },
      { name: "BIPM: the SI defining constants", url: "https://www.bipm.org/en/measurement-units/si-defining-constants" },
    ],
  } satisfies Real<{ moonKm: number; earthRadiusKm: number; moonRadiusKm: number; lightKmPerSecond: number; lightDay: string }>,
  "story-pale-blue-dot": {
    copy: { caption: "The Pale Blue Dot, taken by Voyager 1", source: ["NASA", "The Planetary Society"] },
    data: { date: "1990-02-14" },
    note: "Voyager 1 photographed the Earth as a single point of light on 14 February 1990, at Carl Sagan's suggestion, in a band of scattered sunlight. The story draws that view, not the photograph.",
    sources: [
      { name: "NASA: Voyager 1's Pale Blue Dot", url: "https://science.nasa.gov/resource/voyager-1s-pale-blue-dot/" },
      { name: "The Planetary Society: the Pale Blue Dot", url: "https://www.planetary.org/worlds/pale-blue-dot" },
    ],
  } satisfies Real<{ date: string }>,
};
