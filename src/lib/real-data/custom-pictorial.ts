import type { Categorical, Real } from "@/lib/real-data/types";

/** Figures split into the same parts, top to bottom. Each figure's shares add up to 100, in its own unit. */
interface Figures {
  parts: readonly string[];
  people: readonly { name: string; unit: string; shares: readonly number[] }[];
}

/**
 * Real data for the pictorial drawings, keyed by slug. Only the pictorial builders import it, so it loads with them.
 * Every number and source comes from `docs/real-world-data/custom.md`, where the notes explain each choice.
 */
export const CUSTOM_PICTORIAL = {
  "pictorial-stacked": {
    copy: { caption: "By weight we're mostly oxygen, by atoms hydrogen", source: ["OpenStax", "HyperPhysics"], category: "Element", suffix: "%" },
    data: {
      parts: ["Oxygen", "Carbon", "Hydrogen", "Nitrogen", "Everything else"],
      people: [
        { name: "By weight", unit: "% of body weight", shares: [65, 18.5, 9.5, 3.2, 3.8] },
        { name: "By number of atoms", unit: "% of atoms", shares: [26.4, 10, 61.3, 1.5, 0.7] },
      ],
    },
    note: "The shares of atoms are worked out from the shares by weight with standard atomic weights. Everything else is mostly calcium and phosphorus.",
    sources: [
      {
        name: "OpenStax Anatomy and Physiology 2e: elements of the human body",
        url: "https://openstax.org/books/anatomy-and-physiology-2e/pages/2-1-elements-and-atoms-the-building-blocks-of-matter",
      },
      { name: "HyperPhysics: abundance of elements in the body", url: "http://hyperphysics.phy-astr.gsu.edu/hbase/Tables/elabund.html" },
      { name: "Arizona State University, Ask A Biologist: atoms of life", url: "https://askabiologist.asu.edu/content/atoms-life" },
      { name: "R. Freitas, Nanomedicine: atoms in the human body", url: "http://www.nanomedicine.com/NMI/3.1.htm" },
      { name: "R. Freitas, Nanomedicine: Table 3.1", url: "http://www.nanomedicine.com/NMI/Tables/3.1.jpg" },
    ],
  } satisfies Real<Figures>,
  "isotype-chart": {
    copy: { caption: "If the world were 10 people", source: ["UN agencies", "IEA"], category: "Measure", suffix: "%" },
    data: {
      kind: "categorical",
      categories: ["Live within 4G coverage", "Have electricity at home", "Cook with clean fuels", "Use the internet"],
      series: [{ name: "Share", values: [93, 92, 75, 74] }],
      detail: { head: "Year", values: ["2025", "2024", "2024", "2025"] },
    },
    note: "Every row counts everyone. Each share is a UN agency's estimate, and a separate estimate agrees with it within one point.",
    sources: [
      { name: "ITU: Facts and Figures 2025, mobile network coverage", url: "https://www.itu.int/itu-d/reports/statistics/2025/10/15/ff25-mobile-network-coverage/" },
      { name: "GSMA: The State of Mobile Internet Connectivity 2026", url: "https://www.gsma.com/somic/wp-content/uploads/2026/09/The-State-of-Mobile-Internet-Connectivity-2026.pdf" },
      { name: "World Bank: Tracking SDG7 2026", url: "https://www.worldbank.org/en/news/press-release/2026/06/16/accelerating-universal-energy-access" },
      { name: "IEA: access to electricity in 2024", url: "https://www.iea.org/commentaries/access-to-electricity-stagnates-leaving-globally-730-million-in-the-dark" },
      { name: "UN: Sustainable Development Goals Report 2026, Goal 7", url: "https://unstats.un.org/sdgs/report/2026/Goal-07/" },
      { name: "UN: SDG Extended Report 2026, Goal 7", url: "https://unstats.un.org/sdgs/report/2026/extended-report/Extended-Report-2026_Goal-7.pdf" },
      { name: "IEA: World Energy Outlook 2025, access for all", url: "https://www.iea.org/reports/world-energy-outlook-2025/achieving-access-for-all" },
      { name: "ITU: Facts and Figures 2026", url: "https://www.itu.int/en/mediacentre/Pages/PR-2026-11-03-Facts-and-Figures.aspx" },
      { name: "DataReportal: six billion internet users", url: "https://datareportal.com/reports/digital-2026-six-billion-internet-users" },
    ],
  } satisfies Real<Categorical>,
  "pictorial-bar": {
    copy: { caption: "Battery-electric share of new cars, 2025", source: ["ACEA", "national registration bodies"], category: "Country", suffix: "%" },
    data: {
      kind: "categorical",
      categories: ["Norway", "Denmark", "Netherlands", "Finland", "Sweden", "United Kingdom"],
      series: [{ name: "Battery-electric share of new cars", values: [95.9, 68.5, 40.2, 37.2, 36.5, 23.4] }],
    },
    note: "Only fully electric cars count, so plug-in hybrids are left out. The six countries are examples rather than a ranking.",
    sources: [
      { name: "OFV: car sales in 2025", url: "https://ofv.no/aktuelt/2026/2025-ble-tidenes-rekord%C3%A5r-for-bilsalget" },
      { name: "Statistics Norway: table 14020", url: "https://www.ssb.no/en/statbank/table/14020" },
      { name: "Mobility Denmark: the car year 2025", url: "https://via.ritzau.dk/pressemeddelelse/14736956/bilaret-2025-satte-gronne-rekorder?publisherId=13559753" },
      { name: "Statistics Denmark: new cars in 2025", url: "https://www.dst.dk/da/Statistik/nyheder-analyser-publ/nyt/NytHtml?cid=51749" },
      { name: "BOVAG and RAI Vereniging: car sales in 2025", url: "https://www.bovag.nl/pers/persberichten/autoverkoop-stabiel-in-2025" },
      { name: "Statistics Netherlands: cars with an electric motor", url: "https://www.cbs.nl/en-gb/news/2026/15/almost-a-quarter-more-cars-with-an-electric-motor" },
      { name: "Statistics Finland: new cars in 2025", url: "https://stat.fi/julkaisu/cmfqj2tup86x007w3rjuj9esz" },
      { name: "ACEA: car registrations, December 2025", url: "https://www.acea.auto/files/Press_release_car_registrations_December_2025.pdf" },
      { name: "Mobility Sweden: the vehicle year 2025", url: "https://via.tt.se/pressmeddelande/4201384/svagt-fordonsar-2025-rekordar-for-laddhybrider?publisherId=3236140&lang=sv" },
      { name: "Trafikanalys: vehicles in 2025", url: "https://www.trafa.se/globalassets/statistik/vagtrafik/fordon/2026/fordon-i-lan-och-kommuner-2025.pdf" },
      { name: "SMMT: UK new car market in 2025", url: "https://www.smmt.co.uk/uk-new-car-market-breaches-two-million-as-almost-one-in-four-buyers-go-electric/" },
      {
        name: "UK Department for Transport: vehicle licensing statistics 2025",
        url: "https://www.gov.uk/government/statistics/vehicle-licensing-statistics-2025/vehicle-licensing-statistics-united-kingdom-2025",
      },
    ],
  } satisfies Real<Categorical>,
} satisfies Record<string, Real>;
