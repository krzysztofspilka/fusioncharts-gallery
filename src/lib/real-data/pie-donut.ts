import type { Real } from "@/lib/real-data/types";

/*
 * Real data for the Pie & Donut demos drawn by the pie, funnel, pyramid and multi-level builders, keyed by slug. Every
 * number and source comes from `docs/real-world-data/scroll-pie-xy.md`, where the notes explain each choice.
 */

interface Slice {
  label: string;
  value: number;
  /** The full name, for the tooltip and the data summary, where the label on the chart is short. */
  name?: string;
}

/** Slices of one whole, in the order they are drawn: clockwise from the start, or from the top of a funnel down. */
interface Slices {
  /** What the values measure, for the data summary. */
  measure: string;
  slices: readonly Slice[];
  /** Theme palette positions, one per slice, chosen to carry meaning: iron in rust orange, plants in green. */
  hues: readonly number[];
  /** A headline in the hole of a donut, with a line beneath it. */
  centre?: { value: string; caption: string };
}

/** A whole split into parts, and each part into its own parts: the inner ring and the outer ring. */
interface Rings {
  label: string;
  /** What the values measure, for the data summary. */
  measure: string;
  parts: readonly { label: string; name?: string; slices: readonly Slice[] }[];
}

export const PIE_DONUT: Readonly<Record<string, Real<Slices>>> = {
  "pie-chart": {
    copy: { caption: "What Earth's crust is made of, by weight", source: ["Tennessee Tech", "UNLV"], category: "Element", suffix: "%" },
    data: {
      measure: "Share by weight",
      slices: [
        { label: "Oxygen", value: 46.6 },
        { label: "Silicon", value: 27.7 },
        { label: "Aluminium", value: 8.1 },
        { label: "Iron", value: 5 },
        { label: "All other elements", value: 12.6 },
      ],
      hues: [3, 1, 4, 2, 11],
    },
    note: "The last slice holds every other element. Calcium is the largest of them, at 3.6%.",
    sources: [
      {
        name: "Tennessee Tech: abundances of elements in Earth's crust",
        url: "https://sites.tntech.edu/hwleimer/geol-1040/geol-1040-lecture/abundances-of-chemical-elements-in-the-earths-crust/",
      },
      { name: "UNLV: composition of Earth's crust", url: "https://www.physics.unlv.edu/~jeffery/astro/earth/earth_crust_composition.html" },
    ],
  },
  "donut-chart": {
    copy: { caption: "What the air on Mars is made of", source: ["NASA", "Trainer et al. (2019)"], category: "Gas", suffix: "%" },
    data: {
      measure: "Share by volume",
      slices: [
        { label: "Carbon dioxide", value: 95.1 },
        { label: "Nitrogen", value: 2.59 },
        { label: "Argon", value: 1.94 },
        { label: "Oxygen", value: 0.16 },
        { label: "Carbon monoxide", value: 0.06 },
      ],
      hues: [2, 3, 1, 4, 11],
      centre: { value: "95.1%", caption: "carbon dioxide" },
    },
    note: "These are yearly averages from the Curiosity rover in Gale Crater, by volume. Oxygen and carbon monoxide are slivers, so the table gives their values.",
    sources: [
      { name: "NASA: Mars fact sheet", url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html" },
      { name: "Trainer et al. (2019), JGR Planets: seasons in the air of Mars", url: "https://public.websites.umich.edu/~atreya/Articles/seasonal_variations.pdf" },
    ],
  },
  "pie-3d": {
    copy: { caption: "The 36 plays of Shakespeare's First Folio, 1623", source: ["Folger Shakespeare Library", "Bodleian Libraries"], category: "Kind of play", suffix: " plays" },
    data: {
      measure: "Plays",
      slices: [
        { label: "Comedies", value: 14 },
        { label: "Histories", value: 10 },
        { label: "Tragedies", value: 12 },
      ],
      hues: [7, 3, 5],
    },
    note: "The book's own catalogue lists 35 plays. Troilus and Cressida arrived too late for it and is printed with the tragedies.",
    sources: [
      { name: "Folger Shakespeare Library: what is a First Folio?", url: "https://www.folger.edu/what-is-a-first-folio" },
      { name: "Bodleian Libraries: the catalogue page of its First Folio", url: "https://iiif.bodleian.ox.ac.uk/iiif/image/080d4764-d50b-4fac-bedc-dbe0dd4315c4/full/800,/0/default.jpg" },
      { name: "Bodleian Libraries: First Folio texts", url: "https://firstfolio.bodleian.ox.ac.uk/downloads.html" },
    ],
  },
  "donut-3d": {
    copy: { caption: "The salt in a kilogram of seawater", source: ["TEOS-10 (IOC-UNESCO)", "Segar (AMS)"], category: "Ion", suffix: " g" },
    data: {
      measure: "Salt per kg of seawater",
      slices: [
        { label: "Chloride", value: 19.4 },
        { label: "Sodium", value: 10.8 },
        { label: "Sulfate", value: 2.7 },
        { label: "Magnesium", value: 1.3 },
        { label: "Calcium and potassium", value: 0.8 },
      ],
      hues: [4, 3, 7, 0, 1],
      centre: { value: "35 g", caption: "of salt per kg" },
    },
    note: "The values are for seawater of salinity 35. Chloride and sodium, the two parts of table salt, make up more than 85% of it.",
    sources: [
      { name: "TEOS-10 manual (IOC-UNESCO): the make-up of sea salt", url: "https://www.teos-10.org/pubs/TEOS-10_Manual.pdf" },
      {
        name: "Segar (AMS): dissolved chemicals in seawater",
        url: "https://geo.libretexts.org/Courses/American_Meteorological_Society/Introduction_to_Ocean_Sciences_(Segar)/05%3A_Water_and_Seawater/5.06%3A_Dissolved_Chemicals_in_Seawater",
      },
    ],
  },
  "pie-styling": {
    copy: { caption: "Jupiter holds most of the planets' mass", source: ["NASA JPL", "IAU"], category: "Planet", suffix: " × 10²⁴ kg" },
    data: {
      measure: "Mass",
      slices: [
        { label: "Jupiter", value: 1898.1 },
        { label: "Saturn", value: 568.3 },
        { label: "Neptune", value: 102.4 },
        { label: "Uranus", value: 86.8 },
        { label: "Rocky planets", value: 11.8 },
      ],
      hues: [2, 7, 3, 4, 0],
    },
    note: "The rocky planets are the four inner ones. Earth holds half of their mass.",
    sources: [
      { name: "NASA JPL: planetary physical parameters", url: "https://ssd.jpl.nasa.gov/planets/phys_par.html" },
      { name: "IAU: current best estimates of planetary mass ratios", url: "https://iau-a3.gitlab.io/NSFA/NSFA_cbe.html" },
      { name: "NASA Goddard: planetary fact sheet", url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/" },
    ],
  },
  funnel: {
    copy: { caption: "People who reached the Moon, 1968–2026", source: ["NASA", "Royal Museums Greenwich"], category: "Stage", suffix: " people" },
    data: {
      measure: "People",
      slices: [
        { label: "Travelled to the Moon", value: 28 },
        { label: "Walked on the Moon", value: 12 },
        { label: "Rode the lunar rover", value: 6 },
      ],
      hues: [3, 1, 0],
    },
    note: "The first stage counts people, not trips: three Apollo astronauts went twice. The Artemis II crew added four travellers in April 2026.",
    sources: [
      { name: "NASA: the Moon walkers", url: "https://science.nasa.gov/moon/moon-walkers" },
      { name: "Scientific American: the Artemis II crew", url: "https://www.scientificamerican.com/article/nasa-announces-the-astronaut-crew-for-artemis-ii-lunar-flyby/" },
      { name: "NASA: Artemis II splashdown and return", url: "https://www.nasa.gov/gallery/artemis-ii-splashdown-and-return/" },
      { name: "Royal Museums Greenwich: how many people have walked on the Moon?", url: "https://www.rmg.co.uk/stories/space-astronomy/how-many-people-have-walked-on-moon" },
      { name: "NASA: the Apollo lunar roving vehicle", url: "https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_lrv.html" },
      { name: "Smithsonian: lunar roving vehicle", url: "https://airandspace.si.edu/collection-objects/lunar-roving-vehicle-qualification-test-unit/nasm_A19760746000" },
    ],
  },
  pyramid: {
    copy: { caption: "Energy at each level of a Florida spring", source: ["OpenStax", "SJRWMD"], category: "Feeding level", suffix: " kcal/m²/yr" },
    data: {
      measure: "Energy",
      slices: [
        { label: "Top carnivores (fish)", value: 21 },
        { label: "Carnivores (fish)", value: 383 },
        { label: "Herbivores (insects, snails)", value: 3368 },
        { label: "Producers (plants)", value: 20810 },
      ],
      hues: [2, 5, 7, 0],
    },
    note: "Howard Odum measured these flows at Silver Springs in the 1950s, per square metre each year. Only about one calorie in a thousand that plants capture reaches the top fish.",
    sources: [
      { name: "OpenStax Biology: energy flow through ecosystems", url: "https://openstax.org/books/biology-2e/pages/46-2-energy-flow-through-ecosystems" },
      { name: "SJRWMD: fifty years of Silver Springs ecology", url: "https://aws.sjrwmd.com/SJRWMD/publications/SJ2007-SP4.pdf" },
      { name: "Kemp and Boynton (2004), Ecological Modelling", url: "https://gonzo.cbl.umces.edu/documents/nutrients/EcolMod%20178_43-49.pdf" },
    ],
  },
};

export const PIE_RINGS: Readonly<Record<string, Real<Rings>>> = {
  "multi-level-pie": {
    copy: { caption: "The human genome, chromosome by chromosome", source: ["NCBI", "Ensembl"], category: "Group", suffix: " Mb" },
    data: {
      label: "Human genome",
      measure: "Length",
      parts: [
        {
          label: "Autosomes",
          slices: [
            { label: "1", name: "Chromosome 1", value: 249 },
            { label: "2", name: "Chromosome 2", value: 242.2 },
            { label: "3", name: "Chromosome 3", value: 198.3 },
            { label: "4", name: "Chromosome 4", value: 190.2 },
            { label: "5", name: "Chromosome 5", value: 181.5 },
            { label: "6", name: "Chromosome 6", value: 170.8 },
            { label: "7", name: "Chromosome 7", value: 159.3 },
            { label: "8", name: "Chromosome 8", value: 145.1 },
            { label: "9", name: "Chromosome 9", value: 138.4 },
            { label: "10", name: "Chromosome 10", value: 133.8 },
            { label: "11", name: "Chromosome 11", value: 135.1 },
            { label: "12", name: "Chromosome 12", value: 133.3 },
            { label: "13", name: "Chromosome 13", value: 114.4 },
            { label: "14", name: "Chromosome 14", value: 107 },
            { label: "15", name: "Chromosome 15", value: 102 },
            { label: "16", name: "Chromosome 16", value: 90.3 },
            { label: "17", name: "Chromosome 17", value: 83.3 },
            { label: "18", name: "Chromosome 18", value: 80.4 },
            { label: "19", name: "Chromosome 19", value: 58.6 },
            { label: "20", name: "Chromosome 20", value: 64.4 },
            { label: "21", name: "Chromosome 21", value: 46.7 },
            { label: "22", name: "Chromosome 22", value: 50.8 },
          ],
        },
        {
          label: "X and Y",
          name: "Sex chromosomes",
          slices: [
            { label: "X", name: "Chromosome X", value: 156 },
            { label: "Y", name: "Chromosome Y", value: 57.2 },
          ],
        },
      ],
    },
    note: "Mb means a million base pairs, in the GRCh38 reference genome. The numbering follows size only roughly: chromosome 21 is smaller than 22.",
    sources: [
      {
        name: "NCBI: GRCh38.p14 assembly report",
        url: "https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/001/405/GCF_000001405.40_GRCh38.p14/GCF_000001405.40_GRCh38.p14_assembly_report.txt",
      },
      { name: "Ensembl: GRCh38.p14 assembly", url: "https://rest.ensembl.org/info/assembly/homo_sapiens?content-type=application/json" },
      { name: "UCSC Genome Browser: hg38 chromosome sizes", url: "https://hgdownload.soe.ucsc.edu/goldenPath/hg38/bigZips/hg38.chrom.sizes" },
    ],
  },
};
